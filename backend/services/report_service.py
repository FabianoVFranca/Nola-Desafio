import logging
import json
import hashlib
from datetime import datetime
from typing import Dict, Optional
from fastapi import HTTPException

from ..core.database.postgres_repository import PostgresRepository
from ..core.cache.redis_repository import RedisRepository
from ..models.query_request import QueryRequest
from backend.services.report_strategy_base import ReportStrategy

from .strategies.product_performance_strategy import ProductPerformanceStrategy
from .strategies.kpi_summary_strategy import KpiSummaryStrategy
from .strategies.customer_summary_strategy import CustomerSummaryStrategy
from .strategies.stock_strategy import StockStrategy
from .strategies.profit_margin_strategy import ProfitMarginStrategy
from .strategies.customizations_analysis_strategy import CustomizationsAnalysisStrategy
from .strategies.delivery_geo_analysis_strategy import DeliveryGeoAnalysisStrategy
from .strategies.market_basket_analysis_strategy import MarketBasketAnalysisStrategy
from .strategies.customer_journey_strategy import CustomerJourneyStrategy
from .strategies.demand_forecast_strategy import DemandForecastStrategy

logger = logging.getLogger(__name__)


class ReportService:
    """
    Serviço orquestrador para execução de relatórios.
    Utiliza Strategy Pattern para delegar execução específica a cada tipo de relatório.
    Implementa cache automático para otimizar performance.
    """
    
    def __init__(self, db_repo: PostgresRepository, cache_repo: RedisRepository):
        self.db_repo = db_repo
        self.cache_repo = cache_repo
        self._strategy_map = self._initialize_strategies()
    
    def _initialize_strategies(self) -> Dict[str, ReportStrategy]:
        """
        Inicializa todas as estratégias e cria um mapa de report_name -> Strategy.
        Segue o princípio Open/Closed: fácil adicionar novas estratégias sem modificar código existente.
        """
        return {
            "kpi_summary": KpiSummaryStrategy(self.db_repo),
            "product_performance": ProductPerformanceStrategy(self.db_repo),
            "customer_summary": CustomerSummaryStrategy(self.db_repo),
            "stock": StockStrategy(self.db_repo),
            "profit_margin": ProfitMarginStrategy(self.db_repo),
            "customizations_analysis": CustomizationsAnalysisStrategy(self.db_repo),
            "delivery_geo_analysis": DeliveryGeoAnalysisStrategy(self.db_repo),
            "market_basket_analysis": MarketBasketAnalysisStrategy(self.db_repo),
            "customer_journey": CustomerJourneyStrategy(self.db_repo),
            "demand_forecast": DemandForecastStrategy(self.db_repo),
        }

    async def build_and_run_query(self, query: QueryRequest) -> dict:
        """
        Executa uma query de relatório, verificando cache primeiro.
        Se cache miss, executa a estratégia apropriada e armazena no cache.
        """
        cache_key = self._generate_cache_key(query)
        cached_result = self._get_from_cache(cache_key)
        
        if cached_result is not None:
            return {"source": "cache", "data": cached_result}

        db_result = await self._execute_strategy(query)
        
        if db_result:
            strategy = self._get_strategy(query.report_name)
            ttl_seconds = strategy.cache_ttl_seconds
            self.cache_repo.set_report(cache_key, db_result, ttl_seconds=ttl_seconds)

        return {"source": "database", "data": db_result}
    
    def _get_from_cache(self, cache_key: str) -> Optional[list]:
        """Verifica e retorna dados do cache se disponíveis."""
        cached_result = self.cache_repo.get_report(cache_key)
        if cached_result is not None:
            logger.info(f"Cache HIT for key: {cache_key}")
            return cached_result
        logger.info(f"Cache MISS for key: {cache_key}. Querying database...")
        return None
    
    def _get_strategy(self, report_name: str) -> ReportStrategy:
        """
        Retorna a estratégia apropriada para o report_name.
        Levanta HTTPException se a estratégia não existir.
        """
        if report_name == "sales_count_test":
            raise ValueError("sales_count_test is handled separately")
        
        strategy = self._strategy_map.get(report_name)
        if strategy is None:
            logger.warning(f"Report name desconhecido ou não implementado: {report_name}")
            raise HTTPException(
                status_code=400, 
                detail=f"Report name '{report_name}' não é suportado."
            )
        return strategy
    
    async def _execute_strategy(self, query: QueryRequest) -> list:
        """
        Executa a estratégia apropriada para a query.
        Trata exceções e retorna dados formatados.
        """
        if query.report_name == "sales_count_test":
            sales_count = self.db_repo.get_sales_count()
            return [{"sales_count": sales_count}]
        
        try:
            strategy = self._get_strategy(query.report_name)
            return await strategy.execute(query)
        except HTTPException:
            raise
        except Exception as e:
            logger.error(
                f"Erro ao executar {query.report_name}: {e}", 
                exc_info=True
            )
            raise HTTPException(
                status_code=500, 
                detail="Erro interno ao processar a query."
            )

    def _generate_cache_key(self, query: QueryRequest) -> str:
        try:
            payload = json.loads(query.model_dump_json(exclude_none=True))
            stable_json = json.dumps(payload, sort_keys=True, separators=(",", ":"))
            digest = hashlib.sha256(stable_json.encode("utf-8")).hexdigest()
            return f"report:{query.report_name}:{digest}"
        except Exception as e:
            logger.error(f"Erro ao gerar chave de cache: {e}", exc_info=True)
            return f"report:{query.report_name}:fallback:{datetime.now().strftime('%Y%m%d%H%M')}"