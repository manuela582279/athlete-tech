import math


def calculate_angle(point_a: tuple[float, float], point_b: tuple[float, float], point_c: tuple[float, float]) -> float:
    """Return angle ABC in degrees using vector dot product."""
    ab_x, ab_y = point_a[0] - point_b[0], point_a[1] - point_b[1]
    cb_x, cb_y = point_c[0] - point_b[0], point_c[1] - point_b[1]

    dot = (ab_x * cb_x) + (ab_y * cb_y)
    mag_ab = math.hypot(ab_x, ab_y)
    mag_cb = math.hypot(cb_x, cb_y)

    if mag_ab == 0 or mag_cb == 0:
        return 0.0

    cosine = max(min(dot / (mag_ab * mag_cb), 1.0), -1.0)
    return math.degrees(math.acos(cosine))


def slope_angle_degrees(point_a: tuple[float, float], point_b: tuple[float, float]) -> float:
    """Return the absolute segment angle relative to the horizontal axis."""
    dx = point_b[0] - point_a[0]
    dy = point_b[1] - point_a[1]
    if dx == 0 and dy == 0:
        return 0.0
    return abs(math.degrees(math.atan2(dy, dx)))


def normalize_score(value: float, min_value: float, max_value: float, invert: bool = False) -> float:
    if max_value <= min_value:
        return 0.0
    bounded = max(min(value, max_value), min_value)
    ratio = (bounded - min_value) / (max_value - min_value)
    if invert:
        ratio = 1.0 - ratio
    return round(ratio * 100.0, 2)
