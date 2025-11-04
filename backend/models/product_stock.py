# backend/models/product_stock.py

from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ProductStockBase(BaseModel):
    """Base model para ProductStock."""
    product_id: int
    store_id: int
    quantity: float
    min_stock: Optional[float] = 0
    updated_by: Optional[str] = None

class ProductStockCreate(ProductStockBase):
    """Model para criar/atualizar estoque."""
    pass

class ProductStockUpdate(BaseModel):
    """Model para atualizar parcialmente o estoque."""
    quantity: Optional[float] = None
    min_stock: Optional[float] = None
    updated_by: Optional[str] = None

class StockQuantityChange(BaseModel):
    """Model para incrementar/decrementar quantidade."""
    quantity_change: float  # Pode ser positivo (entrada) ou negativo (saída)
    updated_by: Optional[str] = None

class ProductStockResponse(ProductStockBase):
    """Model de resposta com todos os campos."""
    id: int
    last_updated: datetime
    product_name: Optional[str] = None  # Nome do produto (quando incluído no JOIN)
    store_name: Optional[str] = None    # Nome da loja (quando incluído no JOIN)
    is_low_stock: Optional[bool] = None  # Se está abaixo do mínimo

    class Config:
        from_attributes = True

