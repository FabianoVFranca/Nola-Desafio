# backend/models/profit_margin.py

from pydantic import BaseModel
from typing import Optional, List

class SaleCMVResponse(BaseModel):
    """Resposta com CMV de uma venda específica."""
    sale_id: int
    cmv_total: float
    breakdown: dict  # produtos, items, nested_items

class SaleProfitMarginResponse(BaseModel):
    """Resposta com lucro e margem de uma venda específica."""
    sale_id: int
    revenue: float
    cmv: float
    profit: float
    margin_percentage: float

class PeriodProfitMarginResponse(BaseModel):
    """Resposta com lucro e margem agregados por período."""
    period: dict  # start_date, end_date
    filters: dict  # store_id, channel_id
    totals: dict  # revenue, cmv, profit, margin_percentage
    breakdown: dict  # products_cmv, items_cmv, nested_items_cmv

class ProductCostResponse(BaseModel):
    """Resposta com informações de produto e custo."""
    id: int
    name: str
    cost: float
    total_sales_count: int
    total_quantity_sold: float
    total_revenue: float

