import logging
from fastapi import APIRouter, Depends, HTTPException
from backend.core.database.postgres_repository import PostgresRepository
from backend.models.saved_chart import SavedChartCreate, SavedChartUpdate, SavedChartResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/charts", tags=["charts"])


def get_db_repo() -> PostgresRepository:
    return PostgresRepository()


@router.post("", response_model=SavedChartResponse)
async def create_chart(
    chart_data: SavedChartCreate,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        chart = db_repo.save_chart(
            title=chart_data.title,
            description=chart_data.description,
            config=chart_data.config.model_dump()
        )
        return SavedChartResponse(**chart)
    except Exception as e:
        logger.error(f"Erro ao criar gráfico: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao criar gráfico.")


@router.get("", response_model=list[SavedChartResponse])
async def get_all_charts(
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        charts = db_repo.get_all_charts()
        charts_response = []
        for chart in charts:
            charts_response.append(SavedChartResponse(**chart))
        return charts_response
    except Exception as e:
        logger.error(f"Erro ao buscar gráficos: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar gráficos.")


@router.get("/{chart_id}", response_model=SavedChartResponse)
async def get_chart(
    chart_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        chart = db_repo.get_chart_by_id(chart_id)
        if not chart:
            raise HTTPException(status_code=404, detail="Gráfico não encontrado.")
        return SavedChartResponse(**chart)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao buscar gráfico: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao buscar gráfico.")


@router.put("/{chart_id}", response_model=SavedChartResponse)
async def update_chart(
    chart_id: int,
    chart_data: SavedChartUpdate,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        config_dict = chart_data.config.model_dump() if chart_data.config else None
        chart = db_repo.update_chart(
            chart_id=chart_id,
            title=chart_data.title,
            description=chart_data.description,
            config=config_dict
        )
        if not chart:
            raise HTTPException(status_code=404, detail="Gráfico não encontrado.")
        return SavedChartResponse(**chart)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao atualizar gráfico: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao atualizar gráfico.")


@router.delete("/{chart_id}")
async def delete_chart(
    chart_id: int,
    db_repo: PostgresRepository = Depends(get_db_repo)
):
    try:
        success = db_repo.delete_chart(chart_id)
        if not success:
            raise HTTPException(status_code=404, detail="Gráfico não encontrado.")
        return {"message": "Gráfico deletado com sucesso."}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erro ao deletar gráfico: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao deletar gráfico.")

