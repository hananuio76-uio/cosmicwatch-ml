
from pydantic import BaseModel, Field, field_validator, model_validator
from datetime import datetime
from typing import Optional


class AsteroidRecord(BaseModel):

    des: str
    orbit_id: Optional[int] = None
    jd: float
    cd: datetime
    dist: float = Field(gt=0)
    dist_min: Optional[float] = None
    dist_max: Optional[float] = None
    v_rel: float = Field(gt=0)
    v_inf: Optional[float] = None
    t_sigma_f: Optional[str] = None
    h: Optional[float] = None
    diameter: Optional[float] = None
    diameter_sigma: Optional[float] = None
    fullname: Optional[str] = None

    @field_validator("des")
    @classmethod
    def validate_designation(cls, value):
        if not value.strip():
            raise ValueError("Asteroid designation cannot be empty")
        return value

    @field_validator("dist", "dist_min", "dist_max")
    @classmethod
    def validate_distance(cls, value):
        if value is not None and value <= 0:
            raise ValueError("Distance must be positive")
        return value

    @field_validator("v_rel")
    @classmethod
    def validate_velocity(cls, value):
        if value <= 0:
            raise ValueError("Relative velocity must be positive")
        return value

    @field_validator("cd")
    @classmethod
    def validate_date(cls, value):
        if value < datetime(2024, 1, 1) or value > datetime(2025, 12, 31, 23, 59, 59):
            raise ValueError("Date must be between 2024 and 2025")
        return value

    @model_validator(mode="after")
    def validate_distance_range(self):
        if self.dist_min is not None and self.dist_min > self.dist:
            raise ValueError("Minimum distance cannot exceed distance")

        if self.dist_max is not None and self.dist_max < self.dist:
            raise ValueError("Maximum distance cannot be smaller than distance")

        return self
