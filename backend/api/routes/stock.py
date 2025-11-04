import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from backend.core.database.postgres_repository import PostgresRepository
from backend.services.stock_service import StockService
from backend.models.product_stock import (
    ProductStockCreate,
    ProductStockUpdate,
    ProductStockResponse,
    StockQuantityChange
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/stock", tags=["stock"])


def get_db_repo() -> PostgresRepository:
    return PostgresRepository()


def get_stock_service(db_repo: PostgresRepository = Depends(get_db_repo)) -> StockService:
    return StockService(db_repo=db_repo)


@router.get("/store/{store_id}", response_model=list[ProductStockResponse])
async def get_store_stock(
    store_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        stock = db_repo.get_all_stock_by_store(store_id)
        stock_response = []
        for item in stock:
            stock_response.append(ProductStockResponse(**item))
        return stock_response
    except Exception as e:
        logger.error(f"Erro ao buscar estoque da loja: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar estoque da loja.")


@router.get("/product/{product_id}", response_model=list[ProductStockResponse])
async def get_product_stock(
    product_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        stock = db_repo.get_all_stock_by_product(product_id)
        stock_response = []
        for item in stock:
            stock_response.append(ProductStockResponse(**item))
        return stock_response
    except Exception as e:
        logger.error(f"Erro ao buscar estoque do produto: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar estoque do produto.")


@router.get("/store/{store_id}/product/{product_id}", response_model=ProductStockResponse)
async def get_specific_stock(
    store_id: int,
    product_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        stock = db_repo.get_stock_by_store_and_product(store_id, product_id)
        if not stock:
            raise HTTPException(status_code=404, detail="Estoque não encontrado para este produto nesta loja.")
        return ProductStockResponse(**stock)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao buscar estoque: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar estoque.")


@router.post("", response_model=ProductStockResponse)
async def create_or_update_stock(
    stock_data: ProductStockCreate,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        stock = db_repo.upsert_stock(
            product_id=stock_data.product_id,
            store_id=stock_data.store_id,
            quantity=stock_data.quantity,
            min_stock=stock_data.min_stock,
            updated_by=stock_data.updated_by
        )
        return ProductStockResponse(**stock)
    except Exception as e:
        logger.error(f"Erro ao criar/atualizar estoque: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao criar/atualizar estoque.")


@router.patch("/store/{store_id}/product/{product_id}/quantity", response_model=ProductStockResponse)
async def update_stock_quantity(
    store_id: int,
    product_id: int,
    change: StockQuantityChange,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        stock = db_repo.update_stock_quantity(
            product_id=product_id,
            store_id=store_id,
            quantity_change=change.quantity_change,
            updated_by=change.updated_by
        )
        if not stock:
            raise HTTPException(status_code=404, detail="Estoque não encontrado. Crie o estoque primeiro.")
        return ProductStockResponse(**stock)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao atualizar quantidade de estoque: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao atualizar quantidade de estoque.")


@router.get("/low-stock")
async def get_low_stock(
    store_id: Optional[int] = Query(None, description="ID da loja (opcional)"),
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        low_stock = db_repo.get_low_stock_products(store_id=store_id)
        return {"data": low_stock}
    except Exception as e:
        logger.error(f"Erro ao buscar produtos com estoque baixo: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar produtos com estoque baixo.")


@router.get("/product/{product_id}/consumption")
async def get_product_consumption(
    product_id: int,
    start_date: Optional[str] = Query(None, description="Data inicial (ISO format)"),
    end_date: Optional[str] = Query(None, description="Data final (ISO format)"),
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        from datetime import datetime
        start = datetime.fromisoformat(start_date) if start_date else None
        end = datetime.fromisoformat(end_date) if end_date else None
        
        consumption = db_repo.get_stock_consumption_by_product(
            product_id=product_id,
            start_date=start,
            end_date=end
        )
        return consumption
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Formato de data inválido: {e}")
    except Exception as e:
        logger.error(f"Erro ao calcular consumo: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao calcular consumo do produto.")


@router.post("/process-sale/{sale_id}")
async def process_sale_stock(
    sale_id: int,
    stock_service: StockService = Depends(get_stock_service)
):
    try:
        result = stock_service.process_sale_completion(sale_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Erro ao processar venda {sale_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao processar estoque da venda.")


@router.post("/revert-sale/{sale_id}")
async def revert_sale_stock(
    sale_id: int,
    stock_service: StockService = Depends(get_stock_service)
):
    try:
        result = stock_service.revert_sale_stock(sale_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Erro ao reverter estoque da venda {sale_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao reverter estoque da venda.")

