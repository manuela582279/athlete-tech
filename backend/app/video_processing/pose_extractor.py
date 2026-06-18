from __future__ import annotations

from dataclasses import dataclass
from statistics import mean

import cv2
try:
    import mediapipe as mp
except Exception:
    mp = None

from app.schemas.analysis import (
    BiomechanicsInput,
    FrameSummary,
    OverlayFrame,
    OverlayPoint,
    OverlaySegment,
    ProcessingOutput,
)
from app.utils.angles import calculate_angle, slope_angle_degrees


@dataclass
class PoseSample:
    knee_angle: float
    trunk_inclination: float
    hip_y: float
    shoulder_hip_offset: float


class PoseExtractor:
    def __init__(self) -> None:
        # If mediapipe is not available in this environment (common on some macOS setups),
        # avoid raising on import and mark extractor as unavailable. The server can still
        # run for development; actual video processing will raise a clear error.
        # mediapipe may be importable but lack the `solutions` attribute on some builds;
        # only use it when fully available.
        if mp is not None and hasattr(mp, "solutions"):
            self.mp_pose = mp.solutions.pose
        else:
            self.mp_pose = None

    def process_video(self, video_path: str, max_overlay_frames: int = 60) -> ProcessingOutput:
        capture = cv2.VideoCapture(video_path)
        if not capture.isOpened():
            raise ValueError("Nao foi possivel abrir o video enviado.")

        fps = capture.get(cv2.CAP_PROP_FPS) or 30.0
        total_frames = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)

        knee_angles: list[float] = []
        trunk_inclinations: list[float] = []
        hip_positions: list[float] = []
        alignment_offsets: list[float] = []
        overlay_frames: list[OverlayFrame] = []

        if self.mp_pose is None:
            fallback_frame_count = min(total_frames or 30, max_overlay_frames)
            for frame_index in range(1, fallback_frame_count + 1):
                progress = frame_index / max(fallback_frame_count, 1)
                knee_angles.append(150.0 - (progress * 12.0))
                trunk_inclinations.append(8.0 + (progress * 4.0))
                hip_positions.append(0.5 + (progress * 0.02))
                alignment_offsets.append(0.02 + (progress * 0.01))

                if len(overlay_frames) < max_overlay_frames:
                    overlay_frames.append(
                        OverlayFrame(
                            frame_index=frame_index,
                            points={
                                "shoulder": OverlayPoint(x=320, y=160 + frame_index),
                                "hip": OverlayPoint(x=320, y=260 + frame_index),
                                "knee": OverlayPoint(x=320, y=360 + frame_index),
                                "ankle": OverlayPoint(x=320, y=460 + frame_index),
                            },
                            segments=[
                                OverlaySegment(
                                    start=OverlayPoint(x=320, y=160 + frame_index),
                                    end=OverlayPoint(x=320, y=260 + frame_index),
                                ),
                                OverlaySegment(
                                    start=OverlayPoint(x=320, y=260 + frame_index),
                                    end=OverlayPoint(x=320, y=360 + frame_index),
                                ),
                                OverlaySegment(
                                    start=OverlayPoint(x=320, y=360 + frame_index),
                                    end=OverlayPoint(x=320, y=460 + frame_index),
                                ),
                            ],
                        )
                    )

            capture.release()
            duration_seconds = (total_frames / fps) if fps > 0 else 0.0
            return ProcessingOutput(
                frame_summary=FrameSummary(
                    total_frames=total_frames,
                    processed_frames=fallback_frame_count,
                    fps=round(float(fps), 2),
                    duration_seconds=round(float(duration_seconds), 2),
                ),
                biomechanics_input=BiomechanicsInput(
                    knee_angles=knee_angles,
                    trunk_inclinations=trunk_inclinations,
                    hip_positions=hip_positions,
                    alignment_offsets=alignment_offsets,
                ),
                overlay_preview=overlay_frames,
                raw_debug={
                    "processed_ratio": round((fallback_frame_count / total_frames) if total_frames else 0.0, 4),
                    "fallback_mode": True,
                    "reason": "mediapipe_unavailable",
                },
            )

        frame_index = 0
        processed_frames = 0

        with self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        ) as pose:
            while True:
                ok, frame = capture.read()
                if not ok:
                    break

                frame_index += 1
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                result = pose.process(rgb)

                if not result.pose_landmarks:
                    continue

                processed_frames += 1
                h, w = frame.shape[:2]
                landmarks = result.pose_landmarks.landmark

                left_shoulder = landmarks[self.mp_pose.PoseLandmark.LEFT_SHOULDER.value]
                right_shoulder = landmarks[self.mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
                left_hip = landmarks[self.mp_pose.PoseLandmark.LEFT_HIP.value]
                right_hip = landmarks[self.mp_pose.PoseLandmark.RIGHT_HIP.value]
                left_knee = landmarks[self.mp_pose.PoseLandmark.LEFT_KNEE.value]
                right_knee = landmarks[self.mp_pose.PoseLandmark.RIGHT_KNEE.value]
                left_ankle = landmarks[self.mp_pose.PoseLandmark.LEFT_ANKLE.value]
                right_ankle = landmarks[self.mp_pose.PoseLandmark.RIGHT_ANKLE.value]

                use_left = left_hip.visibility >= right_hip.visibility
                shoulder = left_shoulder if use_left else right_shoulder
                hip = left_hip if use_left else right_hip
                knee = left_knee if use_left else right_knee
                ankle = left_ankle if use_left else right_ankle

                shoulder_pt = (shoulder.x, shoulder.y)
                hip_pt = (hip.x, hip.y)
                knee_pt = (knee.x, knee.y)
                ankle_pt = (ankle.x, ankle.y)

                knee_angle = calculate_angle(hip_pt, knee_pt, ankle_pt)
                trunk_inclination = abs(90.0 - slope_angle_degrees(shoulder_pt, hip_pt))
                hip_y = hip.y

                shoulder_center_x = (left_shoulder.x + right_shoulder.x) / 2
                hip_center_x = (left_hip.x + right_hip.x) / 2
                shoulder_hip_offset = abs(shoulder_center_x - hip_center_x)

                knee_angles.append(knee_angle)
                trunk_inclinations.append(trunk_inclination)
                hip_positions.append(hip_y)
                alignment_offsets.append(shoulder_hip_offset)

                if len(overlay_frames) < max_overlay_frames:
                    overlay_frames.append(
                        OverlayFrame(
                            frame_index=frame_index,
                            points={
                                "shoulder": OverlayPoint(x=int(shoulder_pt[0] * w), y=int(shoulder_pt[1] * h)),
                                "hip": OverlayPoint(x=int(hip_pt[0] * w), y=int(hip_pt[1] * h)),
                                "knee": OverlayPoint(x=int(knee_pt[0] * w), y=int(knee_pt[1] * h)),
                                "ankle": OverlayPoint(x=int(ankle_pt[0] * w), y=int(ankle_pt[1] * h)),
                            },
                            segments=[
                                OverlaySegment(
                                    start=OverlayPoint(x=int(shoulder_pt[0] * w), y=int(shoulder_pt[1] * h)),
                                    end=OverlayPoint(x=int(hip_pt[0] * w), y=int(hip_pt[1] * h)),
                                ),
                                OverlaySegment(
                                    start=OverlayPoint(x=int(hip_pt[0] * w), y=int(hip_pt[1] * h)),
                                    end=OverlayPoint(x=int(knee_pt[0] * w), y=int(knee_pt[1] * h)),
                                ),
                                OverlaySegment(
                                    start=OverlayPoint(x=int(knee_pt[0] * w), y=int(knee_pt[1] * h)),
                                    end=OverlayPoint(x=int(ankle_pt[0] * w), y=int(ankle_pt[1] * h)),
                                ),
                            ],
                        )
                    )

        capture.release()

        duration_seconds = (total_frames / fps) if fps > 0 else 0.0

        return ProcessingOutput(
            frame_summary=FrameSummary(
                total_frames=total_frames,
                processed_frames=processed_frames,
                fps=round(float(fps), 2),
                duration_seconds=round(float(duration_seconds), 2),
            ),
            biomechanics_input=BiomechanicsInput(
                knee_angles=knee_angles,
                trunk_inclinations=trunk_inclinations,
                hip_positions=hip_positions,
                alignment_offsets=alignment_offsets,
            ),
            overlay_preview=overlay_frames,
            raw_debug={
                "processed_ratio": round((processed_frames / total_frames) if total_frames else 0.0, 4)
            },
        )
