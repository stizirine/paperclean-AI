from typing import Optional
from pydantic import BaseModel


class ChartDataPoint(BaseModel):
    date: str
    words: int


class DashboardStats(BaseModel):
    total_words: int
    total_conversions: int
    this_month_words: int
    chart_data: list[ChartDataPoint] = []  # 30 derniers jours
    average_processing_time_ms: Optional[int] = None


class UsageStats(BaseModel):
    date: str
    words: int
