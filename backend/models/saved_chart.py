# backend/models/saved_chart.py

from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime

class SavedChartConfig(BaseModel):
    """Configuração do gráfico salvo."""
    report_name: str
    metrics: List[str]
    dimensions: List[str]
    filters: Dict[str, Any]
    chartType: str  # "bar" | "line" | "pie" | "horizontalBar"
    order_by: Optional[Dict[str, str]] = None
    limit: Optional[int] = 100

class SavedChartBase(BaseModel):
    """Base model para SavedChart."""
    title: str
    description: Optional[str] = None
    config: SavedChartConfig

class SavedChartCreate(SavedChartBase):
    """Model para criar um novo gráfico."""
    pass

class SavedChartUpdate(BaseModel):
    """Model para atualizar um gráfico existente."""
    title: Optional[str] = None
    description: Optional[str] = None
    config: Optional[SavedChartConfig] = None

class SavedChartResponse(SavedChartBase):
    """Model de resposta com todos os campos."""
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

