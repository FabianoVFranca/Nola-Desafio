from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import datetime
from typing import Optional
import logging
from ...core.database.postgres_repository import PostgresRepository
from ...services.anomaly_detector import AnomalyDetector
from ...models.anomaly import AnomalyDetectionRequest, AnomalyDetectionResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/anomalies", tags=["anomalies"])

def get_db_repo() -> PostgresRepository:
    return PostgresRepository()

def get_anomaly_detector(db_repo: PostgresRepository = Depends(get_db_repo)) -> AnomalyDetector:
    return AnomalyDetector(db_repo)

@router.get("", response_model=AnomalyDetectionResponse)
async def detect_anomalies(
    start_date: datetime = Query(..., description="Data inicial do período"),
    end_date: datetime = Query(..., description="Data final do período"),
    metric: str = Query(..., description="Métrica a analisar (faturamento_total, total_de_vendas, ticket_medio)"),
    dimension: Optional[str] = Query(None, description="Dimensão opcional (loja, canal, hora)"),
    store_id: Optional[list[int]] = Query(None, description="Filtro por lojas"),
    channel_id: Optional[list[int]] = Query(None, description="Filtro por canais"),
    sub_brand_id: Optional[list[int]] = Query(None, description="Filtro por tipo de loja"),
    detector: AnomalyDetector = Depends(get_anomaly_detector)
):
    try:
        result = await detector.detect_anomalies(
            start_date=start_date,
            end_date=end_date,
            metric=metric,
            dimension=dimension,
            store_id=store_id,
            channel_id=channel_id,
            sub_brand_id=sub_brand_id
        )
        return AnomalyDetectionResponse(**result)
    except Exception as e:
        logger.error(f"Erro ao detectar anomalias: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Erro ao detectar anomalias: {str(e)}")

@router.post("", response_model=AnomalyDetectionResponse)
async def detect_anomalies_post(
    request: AnomalyDetectionRequest,
    detector: AnomalyDetector = Depends(get_anomaly_detector)
):
    try:
        result = await detector.detect_anomalies(
            start_date=request.start_date,
            end_date=request.end_date,
            metric=request.metric,
            dimension=request.dimension,
            store_id=request.store_id,
            channel_id=request.channel_id,
            sub_brand_id=request.sub_brand_id
        )
        return AnomalyDetectionResponse(**result)
    except Exception as e:
        logger.error(f"Erro ao detectar anomalias: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Erro ao detectar anomalias: {str(e)}")

