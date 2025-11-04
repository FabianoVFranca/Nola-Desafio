from pydantic import BaseModel
from typing import Optional, Literal
from datetime import datetime

class AnomalyDetectionRequest(BaseModel):
    start_date: datetime
    end_date: datetime
    metric: str
    dimension: Optional[str] = None
    store_id: Optional[list[int]] = None
    channel_id: Optional[list[int]] = None
    sub_brand_id: Optional[list[int]] = None

class Anomaly(BaseModel):
    type: Literal["drop", "spike", "outlier"]
    severity: Literal["low", "medium", "high"]
    metric: str
    dimension_value: Optional[str] = None
    current_value: float
    expected_value: float
    deviation_percentage: float
    message: str
    period: dict

class AnomalyDetectionResponse(BaseModel):
    anomalies: list[Anomaly]
    total_anomalies: int
    period: dict
    summary: dict

