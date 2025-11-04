import logging
from fastapi.concurrency import run_in_threadpool
from datetime import datetime

from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class DeliveryGeoAnalysisStrategy(ReportStrategy):
    """
    Estratégia para análise geoespacial de entregas.
    Analisa tempo médio por região, bairros mais pedem, padrões de entrega.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Delivery Geo Analysis: cache de 10 minutos (600s)."""
        return 600

    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        analysis_type = filters.get("analysis_type", "by_neighborhood")
        
        if analysis_type == "by_neighborhood":
            return self._build_by_neighborhood_query(query)
        elif analysis_type == "by_city":
            return self._build_by_city_query(query)
        elif analysis_type == "delivery_performance":
            return self._build_delivery_performance_query(query)
        elif analysis_type == "heatmap_data":
            return self._build_heatmap_data_query(query)
        else:
            return self._build_by_neighborhood_query(query)

    def _build_by_neighborhood_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        
        sql = """
        SELECT 
            da.neighborhood,
            da.city,
            da.state,
            COUNT(*) AS total_deliveries,
            AVG(s.delivery_seconds / 60.0) AS avg_delivery_minutes,
            PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY s.delivery_seconds / 60.0) AS median_delivery_minutes,
            PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY s.delivery_seconds / 60.0) AS p90_delivery_minutes,
            SUM(s.total_amount) AS total_revenue,
            AVG(s.total_amount) AS avg_order_value,
            COUNT(DISTINCT s.store_id) AS stores_serving
        FROM sales s
        JOIN delivery_addresses da ON da.sale_id = s.id
        WHERE s.sale_status_desc = 'COMPLETED'
        AND s.delivery_seconds IS NOT NULL
        AND da.neighborhood IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        if filters.get("store_id"):
            sql += " AND s.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = filters["store_id"]
        
        if filters.get("city"):
            sql += " AND da.city = %(city)s"
            params["city"] = filters["city"]
        
        sql += """
        GROUP BY da.neighborhood, da.city, da.state
        HAVING COUNT(*) >= 5
        ORDER BY total_deliveries DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_by_city_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        
        sql = """
        SELECT 
            da.city,
            da.state,
            COUNT(*) AS total_deliveries,
            AVG(s.delivery_seconds / 60.0) AS avg_delivery_minutes,
            PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY s.delivery_seconds / 60.0) AS p90_delivery_minutes,
            SUM(s.total_amount) AS total_revenue,
            AVG(s.total_amount) AS avg_order_value,
            COUNT(DISTINCT s.store_id) AS stores_serving,
            COUNT(DISTINCT da.neighborhood) AS neighborhoods_served
        FROM sales s
        JOIN delivery_addresses da ON da.sale_id = s.id
        WHERE s.sale_status_desc = 'COMPLETED'
        AND s.delivery_seconds IS NOT NULL
        AND da.city IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
        GROUP BY da.city, da.state
        HAVING COUNT(*) >= 10
        ORDER BY total_deliveries DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_delivery_performance_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        
        sql = """
        SELECT 
            s.store_id,
            st.name AS store_name,
            COUNT(*) AS total_deliveries,
            AVG(s.delivery_seconds / 60.0) AS avg_delivery_minutes,
            PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY s.delivery_seconds / 60.0) AS median_delivery_minutes,
            PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY s.delivery_seconds / 60.0) AS p90_delivery_minutes,
            COUNT(CASE WHEN s.delivery_seconds / 60.0 <= 30 THEN 1 END) AS on_time_deliveries,
            COUNT(CASE WHEN s.delivery_seconds / 60.0 > 45 THEN 1 END) AS late_deliveries,
            ROUND(
                100.0 * COUNT(CASE WHEN s.delivery_seconds / 60.0 <= 30 THEN 1 END) / 
                NULLIF(COUNT(*), 0), 
                2
            ) AS on_time_rate
        FROM sales s
        JOIN stores st ON st.id = s.store_id
        WHERE s.sale_status_desc = 'COMPLETED'
        AND s.delivery_seconds IS NOT NULL
        AND EXISTS (
            SELECT 1 FROM delivery_addresses da WHERE da.sale_id = s.id
        )
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
        GROUP BY s.store_id, st.name
        HAVING COUNT(*) >= 10
        ORDER BY on_time_rate DESC, avg_delivery_minutes ASC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_heatmap_data_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 1000
        
        sql = """
        SELECT 
            da.latitude,
            da.longitude,
            da.neighborhood,
            da.city,
            COUNT(*) AS delivery_count,
            AVG(s.delivery_seconds / 60.0) AS avg_delivery_minutes,
            SUM(s.total_amount) AS total_revenue
        FROM sales s
        JOIN delivery_addresses da ON da.sale_id = s.id
        WHERE s.sale_status_desc = 'COMPLETED'
        AND s.delivery_seconds IS NOT NULL
        AND da.latitude IS NOT NULL
        AND da.longitude IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
        GROUP BY da.latitude, da.longitude, da.neighborhood, da.city
        ORDER BY delivery_count DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    async def execute(self, query: QueryRequest) -> list[dict]:
        sql, params = self._build_sql_query(query)
        logger.info(f"Executando análise geoespacial: {sql[:100]}...")
        result = await run_in_threadpool(self.db_repo.execute_query, sql, params)
        return result

