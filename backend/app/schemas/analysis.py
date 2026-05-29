from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class BiomechanicsMetrics(BaseModel):
    knee_angle_avg: float = Field(..., description="Average knee angle in degrees")
    knee_angle_min: float
    knee_angle_max: float
    trunk_inclination_avg: float = Field(..., description="Average trunk inclination in degrees")
    hip_stability_index: float = Field(..., description="0 to 100; higher is more stable")
    body_alignment_score: float = Field(..., description="0 to 100")
    movement_stability_score: float = Field(..., description="0 to 100")
    technical_score: float = Field(..., description="0 to 100")


class FrameSummary(BaseModel):
    total_frames: int
    processed_frames: int
    fps: float
    duration_seconds: float


class MovementStatistics(BaseModel):
    average_stability: float = Field(..., description="Estabilidade média da movimentação 0-100")
    asymmetry_level: float = Field(..., description="Nível de assimetria 0-100, menor é melhor")
    consistency_score: float = Field(..., description="Consistência do padrão motor 0-100")
    fatigue_tendency: float = Field(..., description="Tendência de fadiga detectada 0-100")
    symmetry_notes: list[str] = Field(default_factory=list)


class PostureCorrection(BaseModel):
    area: str = Field(..., description="Área do corpo a corrigir")
    issue: str = Field(..., description="Problema identificado")
    correction: str = Field(..., description="Correção recomendada")
    injury_risk: str = Field(..., description="Risco de lesão: baixo/médio/alto")
    priority: int = Field(..., description="Prioridade 1-5, onde 5 é mais crítico")


class InsightPayload(BaseModel):
    summary: str
    technical_feedback: list[str]
    improvement_suggestions: list[str]
    posture_corrections: list[PostureCorrection] = Field(default_factory=list)
    statistics: Optional[MovementStatistics] = None
    injury_prevention_tips: list[str] = Field(default_factory=list)
    overall_assessment: str = Field(default="")


class AnalysisResult(BaseModel):
    id: str
    athlete_id: str
    file_name: str
    status: Literal["processing", "done", "error"]
    created_at: datetime
    updated_at: datetime
    frame_summary: Optional[FrameSummary] = None
    biomechanics: Optional[BiomechanicsMetrics] = None
    ai_feedback: Optional[InsightPayload] = None
    warnings: list[str] = Field(default_factory=list)
    error_message: Optional[str] = None


class AnalysisListResponse(BaseModel):
    items: list[AnalysisResult]
    total: int


class AnalysisUploadResponse(BaseModel):
    analysis_id: str
    status: Literal["processing"]
    message: str


class BiomechanicsInput(BaseModel):
    knee_angles: list[float]
    trunk_inclinations: list[float]
    hip_positions: list[float]
    alignment_offsets: list[float]


class OverlayPoint(BaseModel):
    x: int
    y: int


class OverlaySegment(BaseModel):
    start: OverlayPoint
    end: OverlayPoint


class OverlayFrame(BaseModel):
    frame_index: int
    points: dict[str, OverlayPoint]
    segments: list[OverlaySegment]


class ProcessingOutput(BaseModel):
    frame_summary: FrameSummary
    biomechanics_input: BiomechanicsInput
    overlay_preview: list[OverlayFrame]
    raw_debug: dict[str, Any] = Field(default_factory=dict)
