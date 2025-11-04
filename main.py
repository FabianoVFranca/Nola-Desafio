import logging
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
from backend.core.database.postgres_repository import PostgresRepository
from backend.core.cache.redis_repository import RedisRepository
from fastapi.middleware.cors import CORSMiddleware
from backend.services.report_service import ReportService
from backend.models.query_request import QueryRequest
from backend.api.routes import filters, charts, stock, profit, anomalies

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

VIEWS_TO_CHECK = [
    'mv_kpi_summary_hourly',
    'mv_product_performance_hourly',
    'mv_customer_summary',
]

def check_and_populate_mvs():
    try:
        db_repo = PostgresRepository()
        
        if not db_repo.check_connection():
            logger.warning("Não foi possível conectar ao banco. Pulando verificação de MVs.")
            return
        
        logger.info("Verificando se Materialized Views precisam ser populadas...")
        
        for view_name in VIEWS_TO_CHECK:
            try:
                query = f"SELECT COUNT(*) as total FROM {view_name}"
                result = db_repo.execute_query(query, {})
                
                if result and len(result) > 0:
                    count = result[0].get('total', 0)
                    
                    if count == 0:
                        logger.info(f"MV '{view_name}' está vazia. Atualizando...")
                        db_repo.refresh_materialized_view(view_name)
                        logger.info(f"✓ MV '{view_name}' atualizada com sucesso.")
                    else:
                        logger.debug(f"MV '{view_name}' já possui {count} registros. OK.")
            except Exception as e:
                logger.error(f"Erro ao verificar/popular MV '{view_name}': {e}", exc_info=True)
        
        logger.info("Verificação de Materialized Views concluída.")
        
    except Exception as e:
        logger.error(f"Erro ao verificar Materialized Views: {e}", exc_info=True)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Iniciando API...")
    check_and_populate_mvs()
    yield
    logger.info("Encerrando API...")

app = FastAPI(title="Nola Analytics API", lifespan=lifespan)

origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(GZipMiddleware, minimum_size=1024)

app.include_router(filters.router)
app.include_router(charts.router)
app.include_router(stock.router)
app.include_router(profit.router)
app.include_router(anomalies.router)

def get_db_repo() -> PostgresRepository:
    return PostgresRepository()

def get_cache_repo() -> RedisRepository:
    return RedisRepository()

def get_report_service(
    db_repo: PostgresRepository = Depends(get_db_repo),
    cache_repo: RedisRepository = Depends(get_cache_repo)
) -> ReportService:
    return ReportService(db_repo=db_repo, cache_repo=cache_repo)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Welcome to Nola Analytics API"}

@app.post("/api/query")
async def run_query(
    query: QueryRequest,
    service: ReportService = Depends(get_report_service)
):
    try:
        result = await service.build_and_run_query(query)
        return result
    except HTTPException as he:
        logger.warning(f"HTTPException no /api/query: {he.detail}")
        raise he
    except Exception as e:
        logger.error(f"Erro inesperado no endpoint /api/query: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro interno do servidor.")