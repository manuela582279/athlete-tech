from __future__ import annotations

import asyncio
import os
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path

from app.ai.groq_client import GroqClient
from app.schemas.analysis import AnalysisResult
from app.services.biomechanics_service import BiomechanicsService
from app.video_processing.pose_extractor import PoseExtractor


class AnalysisService:
    def __init__(self) -> None:
        self._store: dict[str, AnalysisResult] = {}
        self._extractor = PoseExtractor()
        self._biomechanics = BiomechanicsService()
        self._groq = GroqClient()

    def list_analyses(self) -> list[AnalysisResult]:
        return sorted(self._store.values(), key=lambda item: item.created_at, reverse=True)

    def get_analysis(self, analysis_id: str) -> AnalysisResult:
        if analysis_id not in self._store:
            raise KeyError("Analise nao encontrada")
        return self._store[analysis_id]

    def create_processing_record(self, athlete_id: str, file_name: str) -> AnalysisResult:
        now = datetime.now(timezone.utc)
        analysis = AnalysisResult(
            id=str(uuid.uuid4()),
            athlete_id=athlete_id,
            file_name=file_name,
            status="processing",
            created_at=now,
            updated_at=now,
        )
        self._store[analysis.id] = analysis
        return analysis

    async def process_video(self, analysis_id: str, video_path: str) -> None:
        analysis = self.get_analysis(analysis_id)
        try:
            processing_output = await asyncio.to_thread(self._extractor.process_video, video_path)
            metrics = self._biomechanics.calculate_metrics(processing_output.biomechanics_input)
            ai_feedback = await self._groq.generate_analysis(metrics)

            completed = analysis.model_copy(
                update={
                    "status": "done",
                    "frame_summary": processing_output.frame_summary,
                    "biomechanics": metrics,
                    "ai_feedback": ai_feedback,
                    "warnings": (
                        ["Poucos frames validos detectados para alta confiabilidade."]
                        if processing_output.frame_summary.processed_frames < 20
                        else []
                    ),
                    "updated_at": datetime.now(timezone.utc),
                }
            )
            self._store[analysis_id] = completed
        except Exception as exc:
            failed = analysis.model_copy(
                update={
                    "status": "error",
                    "error_message": str(exc),
                    "updated_at": datetime.now(timezone.utc),
                }
            )
            self._store[analysis_id] = failed
        finally:
            try:
                Path(video_path).unlink(missing_ok=True)
            except OSError:
                pass


analysis_service = AnalysisService()


def build_upload_path(file_name: str) -> str:
    uploads_dir = Path(tempfile.gettempdir()) / "athlete-tech-uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    extension = Path(file_name).suffix or ".mp4"
    safe_name = f"{uuid.uuid4().hex}{extension}"
    return os.fspath(uploads_dir / safe_name)
