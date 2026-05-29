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


class InsightPayload(BaseModel):
    summary: str
    technical_feedback: list[str]
    improvement_suggestions: list[str]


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
