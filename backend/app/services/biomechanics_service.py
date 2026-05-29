from __future__ import annotations

import numpy as np
import pandas as pd

from app.schemas.analysis import BiomechanicsInput, BiomechanicsMetrics
from app.utils.angles import normalize_score


class BiomechanicsService:
    def calculate_metrics(self, payload: BiomechanicsInput) -> BiomechanicsMetrics:
        knee = np.array(payload.knee_angles, dtype=float)
        trunk = np.array(payload.trunk_inclinations, dtype=float)
        hip = np.array(payload.hip_positions, dtype=float)
        offsets = np.array(payload.alignment_offsets, dtype=float)

        if knee.size == 0 or trunk.size == 0:
            raise ValueError("Nao foram detectados landmarks suficientes para analise biomecanica.")

        knee_avg = float(np.mean(knee))
        knee_min = float(np.min(knee))
        knee_max = float(np.max(knee))
        trunk_avg = float(np.mean(trunk))

        hip_std = float(np.std(hip)) if hip.size > 1 else 0.0
        align_avg = float(np.mean(offsets)) if offsets.size else 0.0

        hip_stability_index = normalize_score(hip_std, min_value=0.0, max_value=0.08, invert=True)
        body_alignment_score = normalize_score(align_avg, min_value=0.0, max_value=0.12, invert=True)

        trunk_consistency = float(np.std(trunk)) if trunk.size > 1 else 0.0
        movement_stability_score = normalize_score(trunk_consistency, 0.0, 12.0, invert=True)

        technical_series = pd.Series(
            [
                normalize_score(abs(knee_avg - 150.0), 0.0, 55.0, invert=True),
                normalize_score(trunk_avg, 0.0, 35.0, invert=True),
                hip_stability_index,
                body_alignment_score,
            ],
            dtype=float,
        )
        technical_score = round(float(technical_series.mean()), 2)

        return BiomechanicsMetrics(
            knee_angle_avg=round(knee_avg, 2),
            knee_angle_min=round(knee_min, 2),
            knee_angle_max=round(knee_max, 2),
            trunk_inclination_avg=round(trunk_avg, 2),
            hip_stability_index=round(hip_stability_index, 2),
            body_alignment_score=round(body_alignment_score, 2),
            movement_stability_score=round(movement_stability_score, 2),
            technical_score=technical_score,
        )
