import logging
from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from typing import Optional
from backend.core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/filters", tags=["filters"])


def get_db_repo() -> PostgresRepository:
    return PostgresRepository()


@router.get("/channels")
async def get_channels_list(
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        # Busca apenas canais únicos por nome, pegando o primeiro ID de cada
        query = """
            SELECT DISTINCT ON (name) id, name 
            FROM channels 
            WHERE brand_id = 1
            ORDER BY name, id
        """
        channels = await run_in_threadpool(db_repo.execute_query, sql_query=query, params={})
        return {"data": channels}
    except Exception as e:
        logger.error(f"Erro ao buscar lista de canais: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar canais")


@router.get("/stores")
async def get_stores_list(
    sub_brand_id: Optional[int] = None,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        if sub_brand_id:
            query = "SELECT id, name FROM stores WHERE sub_brand_id = %(sub_brand_id)s ORDER BY name"
            stores = await run_in_threadpool(db_repo.execute_query, sql_query=query, params={"sub_brand_id": sub_brand_id})
        else:
            query = "SELECT id, name FROM stores ORDER BY name"
            stores = await run_in_threadpool(db_repo.execute_query, sql_query=query, params={})
        return {"data": stores}
    except Exception as e:
        logger.error(f"Erro ao buscar lista de lojas: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar lojas")


@router.get("/sub_brands")
async def get_sub_brands_list(
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        # Busca apenas sub_brands únicos por nome, pegando o primeiro ID de cada
        query = """
            SELECT DISTINCT ON (name) id, name 
            FROM sub_brands 
            WHERE brand_id = 1
            ORDER BY name, id
        """
        sub_brands = await run_in_threadpool(db_repo.execute_query, sql_query=query, params={})
        return {"data": sub_brands}
    except Exception as e:
        logger.error(f"Erro ao buscar lista de sub-brands: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar sub-brands")

