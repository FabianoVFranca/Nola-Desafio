# backend/models/query_request.py

from pydantic import BaseModel
from typing import List, Dict, Optional, Any
from datetime import datetime

class DateRangeFilter(BaseModel):
    """Define um filtro de intervalo de datas opcional."""
    start: datetime
    end: datetime

class QueryRequest(BaseModel):
    """
    Define a estrutura JSON que a API espera para uma pergunta de análise.
    Isto é o que o 'main.py' e o 'report_service.py' importam.
    """
    report_name: str # Ex: "kpi_summary", "product_performance"
    metrics: List[str] # Ex: ["faturamento_total", "ticket_medio"]
    dimensions: List[str] # Ex: ["canal", "loja"]
    filters: Optional[Dict[str, Any]] = {}
    limit: Optional[int] = 100
    order_by: Optional[Dict[str, str]] = None