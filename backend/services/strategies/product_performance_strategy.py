import logging
from fastapi.concurrency import run_in_threadpool
from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)


class ProductPerformanceStrategy(ReportStrategy):
    """
    Estratégia para análise de performance de produtos.
    Utiliza Materialized View para agregações otimizadas.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Product Performance: cache de 10 minutos (600s)."""
        return 600
    
    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo
        self.materialized_view_name = "mv_product_performance_hourly"

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        params = {}
        safe_filters = query.filters or {}
        needs_stores_join = False

        sql = f"""
        SELECT
            p.name AS product_name,
            SUM(mv.quantidade_vendida) AS quantidade_vendida,
            SUM(mv.faturamento_produto) AS faturamento_produto
        FROM
            {self.materialized_view_name} mv
        JOIN
            products p ON mv.product_id = p.id
        JOIN
            channels c ON mv.channel_id = c.id
        """
        
        needs_stores_join = "sub_brand_id" in safe_filters or "store_id" in safe_filters
        if needs_stores_join:
            sql += " JOIN stores s ON mv.store_id = s.id"
        
        where_clauses = []
        
        if "dateRange" in safe_filters:
            where_clauses.append("mv.hora >= %(start_date)s AND mv.hora <= %(end_date)s")
            params["start_date"] = safe_filters["dateRange"]["start"]
            params["end_date"] = safe_filters["dateRange"]["end"]
        
        if "store_id" in safe_filters:
            where_clauses.append("mv.store_id = ANY(%(store_ids)s)")
            params["store_ids"] = safe_filters["store_id"]
        
        if "sub_brand_id" in safe_filters:
            where_clauses.append("s.sub_brand_id = %(sub_brand_id)s")
            params["sub_brand_id"] = safe_filters["sub_brand_id"]
        
        if safe_filters.get("delivery_only") is True:
            where_clauses.append("c.type = 'D'")
        
        if where_clauses:
            sql += " WHERE " + " AND ".join(where_clauses)

        sql += " GROUP BY p.name"
        
        order_metric = query.order_by and list(query.order_by.keys())[0] or "quantidade_vendida"
        if order_metric not in ["quantidade_vendida", "faturamento_produto"]:
            order_metric = "quantidade_vendida"
        
        sql += f" ORDER BY {order_metric} DESC"

        sql += " LIMIT %(limit)s"
        params["limit"] = query.limit or 10

        logger.info(f"SQL Gerado (ProductPerformance): {sql}")
        return sql, params

    async def execute(self, query: QueryRequest) -> list:
        sql_query, params = self._build_sql_query(query)
        result = await run_in_threadpool(
            self.db_repo.execute_query,
            sql_query=sql_query,
            params=params
        )
        return result