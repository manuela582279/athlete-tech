from __future__ import annotations

import asyncio
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from app.ai.groq_client import GroqClient
from app.schemas.analysis import AnalysisResult
from app.services.biomechanics_service import BiomechanicsService
from app.video_processing.pose_extractor import PoseExtractor
from app.db.supabase_client import supabase_client


class AnalysisService:
    def __init__(self) -> None:
        self._store: dict[str, AnalysisResult] = {}
        self._extractor = PoseExtractor()
        self._biomechanics = BiomechanicsService()
        self._groq = GroqClient()
        self._use_supabase = supabase_client.enabled()

    def list_analyses(self) -> list[AnalysisResult]:
        if self._use_supabase:
            rows = supabase_client.list_analyses(limit=200)
            results: list[AnalysisResult] = []
            for r in rows:
                # convert datetime strings where necessary
                try:
                    r["created_at"] = r.get("created_at")
                    r["updated_at"] = r.get("updated_at")
                    results.append(AnalysisResult(**r))
                except Exception:
                    continue
            return results

        return sorted(self._store.values(), key=lambda item: item.created_at, reverse=True)

    def delete_error_analyses(self) -> int:
        if self._use_supabase:
            return supabase_client.delete_analyses_by_status("error")

        error_ids = [analysis_id for analysis_id, item in self._store.items() if item.status == "error"]
        for analysis_id in error_ids:
            self._store.pop(analysis_id, None)
        return len(error_ids)

    def get_analysis(self, analysis_id: str) -> AnalysisResult:
        if self._use_supabase:
            row = supabase_client.get_analysis(analysis_id)
            if not row:
                raise KeyError("Analise nao encontrada")
            return AnalysisResult(**row)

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

        if self._use_supabase:
            payload = analysis.model_dump()
            # convert datetimes to ISO
            payload["created_at"] = analysis.created_at.isoformat()
            payload["updated_at"] = analysis.updated_at.isoformat()
            try:
                supabase_client.insert_analysis(payload)
            except Exception:
                pass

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
            if self._use_supabase:
                try:
                    updates = completed.model_dump()
                    updates["updated_at"] = completed.updated_at.isoformat()
                    supabase_client.update_analysis(analysis_id, updates)
                except Exception:
                    pass
        except Exception as exc:
            failed = analysis.model_copy(
                update={
                    "status": "error",
                    "error_message": str(exc),
                    "updated_at": datetime.now(timezone.utc),
                }
            )
            self._store[analysis_id] = failed
            if self._use_supabase:
                try:
                    updates = failed.model_dump()
                    updates["updated_at"] = failed.updated_at.isoformat()
                    supabase_client.update_analysis(analysis_id, updates)
                except Exception:
                    pass
        finally:
            try:
                Path(video_path).unlink(missing_ok=True)
            except OSError:
                pass


analysis_service = AnalysisService()


def build_upload_path(file_name: str) -> str:
    uploads_dir = Path("tmp_uploads")
    uploads_dir.mkdir(parents=True, exist_ok=True)
    extension = Path(file_name).suffix or ".mp4"
    safe_name = f"{uuid.uuid4().hex}{extension}"
    return os.fspath(uploads_dir / safe_name)
