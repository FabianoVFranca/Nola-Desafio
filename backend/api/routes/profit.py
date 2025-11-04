import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from backend.core.database.postgres_repository import PostgresRepository
from backend.models.profit_margin import (
    SaleCMVResponse,
    SaleProfitMarginResponse,
    PeriodProfitMarginResponse,
    ProductCostResponse
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/profit", tags=["profit"])


def get_db_repo() -> PostgresRepository:
    return PostgresRepository()


@router.get("/sale/{sale_id}/cmv", response_model=SaleCMVResponse)
async def get_sale_cmv(
    sale_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        cmv_data = db_repo.calculate_sale_cmv(sale_id)
        if not cmv_data:
            raise HTTPException(status_code=404, detail=f"Venda {sale_id} não encontrada.")
        return SaleCMVResponse(**cmv_data)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao calcular CMV da venda {sale_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao calcular CMV da venda.")


@router.get("/sale/{sale_id}", response_model=SaleProfitMarginResponse)
async def get_sale_profit_margin(
    sale_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        profit_data = db_repo.calculate_profit_margin_by_sale(sale_id)
        if not profit_data:
            raise HTTPException(status_code=404, detail=f"Venda {sale_id} não encontrada.")
        return SaleProfitMarginResponse(**profit_data)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao calcular lucro/margem da venda {sale_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao calcular lucro/margem da venda.")


@router.get("/period", response_model=PeriodProfitMarginResponse)
async def get_period_profit_margin(
    start_date: str = Query(..., description="Data inicial (ISO format: YYYY-MM-DD)"),
    end_date: str = Query(..., description="Data final (ISO format: YYYY-MM-DD)"),
    store_id: Optional[int] = Query(None, description="ID da loja (opcional)"),
    channel_id: Optional[int] = Query(None, description="ID do canal (opcional)"),
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        from datetime import datetime
        start = datetime.fromisoformat(start_date)
        end = datetime.fromisoformat(end_date)
        
        if start > end:
            raise HTTPException(status_code=400, detail="Data inicial deve ser anterior à data final.")
        
        result = db_repo.calculate_profit_margin_by_period(
            start_date=start,
            end_date=end,
            store_id=store_id,
            channel_id=channel_id
        )
        return PeriodProfitMarginResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Formato de data inválido: {e}")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao calcular lucro/margem por período: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao calcular lucro/margem por período.")


@router.get("/products", response_model=list[ProductCostResponse])
async def get_products_with_cost(
    store_id: Optional[int] = Query(None, description="ID da loja (opcional)"),
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        products = db_repo.get_products_with_cost(store_id=store_id)
        products_response = []
        for product in products:
            products_response.append(ProductCostResponse(**product))
        return products_response
    except Exception as e:
        logger.error(f"Erro ao buscar produtos com custo: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar produtos com custo.")

