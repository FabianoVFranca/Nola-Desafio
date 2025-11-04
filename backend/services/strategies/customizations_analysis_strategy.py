import logging
from fastapi.concurrency import run_in_threadpool
from datetime import datetime

from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class CustomizationsAnalysisStrategy(ReportStrategy):
    """
    Estratégia para análise de customizações de produtos.
    Analisa items mais vendidos, produtos com mais alterações, padrões de remoções.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Customizations Analysis: cache de 10 minutos (600s)."""
        return 600

    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        analysis_type = filters.get("analysis_type", "top_items")
        
        if analysis_type == "top_items":
            return self._build_top_items_query(query)
        elif analysis_type == "product_modifications":
            return self._build_product_modifications_query(query)
        elif analysis_type == "removals":
            return self._build_removals_query(query)
        elif analysis_type == "items_by_product":
            return self._build_items_by_product_query(query)
        else:
            return self._build_top_items_query(query)

    def _build_top_items_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        
        sql = """
        SELECT 
            i.name AS item_name,
            i.id AS item_id,
            og.name AS option_group_name,
            COUNT(*) AS times_added,
            SUM(ips.additional_price) AS total_revenue,
            AVG(ips.additional_price) AS avg_price,
            COUNT(DISTINCT ps.product_id) AS products_used_with,
            COUNT(DISTINCT ps.sale_id) AS sales_count
        FROM item_product_sales ips
        JOIN items i ON i.id = ips.item_id
        JOIN product_sales ps ON ps.id = ips.product_sale_id
        JOIN sales s ON s.id = ps.sale_id
        LEFT JOIN option_groups og ON og.id = ips.option_group_id
        WHERE s.sale_status_desc = 'COMPLETED'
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
        
        if filters.get("channel_id"):
            sql += " AND s.channel_id = ANY(%(channel_ids)s)"
            params["channel_ids"] = filters["channel_id"]
        
        if filters.get("sub_brand_id"):
            sub_brand_ids = filters["sub_brand_id"]
            if isinstance(sub_brand_ids, list) and len(sub_brand_ids) > 0:
                sql += " AND s.sub_brand_id = ANY(%(sub_brand_ids)s)"
                params["sub_brand_ids"] = sub_brand_ids
        
        sql += """
        GROUP BY i.id, i.name, og.name
        ORDER BY times_added DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_product_modifications_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        
        sql = """
        SELECT 
            p.name AS product_name,
            p.id AS product_id,
            COUNT(DISTINCT ps.sale_id) AS total_sales,
            COUNT(DISTINCT CASE WHEN ips.id IS NOT NULL THEN ps.sale_id END) AS sales_with_modifications,
            COUNT(ips.id) AS total_modifications,
            COUNT(DISTINCT ips.item_id) AS unique_items_added,
            ROUND(
                100.0 * COUNT(DISTINCT CASE WHEN ips.id IS NOT NULL THEN ps.sale_id END) / 
                NULLIF(COUNT(DISTINCT ps.sale_id), 0), 
                2
            ) AS modification_rate
        FROM product_sales ps
        JOIN products p ON p.id = ps.product_id
        JOIN sales s ON s.id = ps.sale_id
        LEFT JOIN item_product_sales ips ON ips.product_sale_id = ps.id
        WHERE s.sale_status_desc = 'COMPLETED'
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
        
        if filters.get("sub_brand_id"):
            sub_brand_ids = filters["sub_brand_id"]
            if isinstance(sub_brand_ids, list) and len(sub_brand_ids) > 0:
                sql += " AND s.sub_brand_id = ANY(%(sub_brand_ids)s)"
                params["sub_brand_ids"] = sub_brand_ids
        
        sql += """
        GROUP BY p.id, p.name
        HAVING COUNT(DISTINCT ps.sale_id) >= 10
        ORDER BY modification_rate DESC, total_modifications DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_removals_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        
        sql = """
        SELECT 
            i.name AS item_name,
            i.id AS item_id,
            og.name AS option_group_name,
            COUNT(*) AS times_removed,
            COUNT(DISTINCT ps.product_id) AS products_affected,
            COUNT(DISTINCT ps.sale_id) AS sales_affected
        FROM item_product_sales ips
        JOIN items i ON i.id = ips.item_id
        JOIN product_sales ps ON ps.id = ips.product_sale_id
        JOIN sales s ON s.id = ps.sale_id
        LEFT JOIN option_groups og ON og.id = ips.option_group_id
        WHERE s.sale_status_desc = 'COMPLETED'
        AND ips.additional_price <= 0
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
        GROUP BY i.id, i.name, og.name
        ORDER BY times_removed DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_items_by_product_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        product_id = filters.get("product_id")
        limit = query.limit or 50
        
        if not product_id:
            return "SELECT NULL LIMIT 0", {}
        
        sql = """
        SELECT 
            i.name AS item_name,
            i.id AS item_id,
            og.name AS option_group_name,
            COUNT(*) AS times_added,
            SUM(ips.additional_price) AS total_revenue,
            AVG(ips.additional_price) AS avg_price,
            COUNT(DISTINCT ps.sale_id) AS sales_count
        FROM item_product_sales ips
        JOIN items i ON i.id = ips.item_id
        JOIN product_sales ps ON ps.id = ips.product_sale_id
        JOIN sales s ON s.id = ps.sale_id
        LEFT JOIN option_groups og ON og.id = ips.option_group_id
        WHERE s.sale_status_desc = 'COMPLETED'
        AND ps.product_id = %(product_id)s
        """
        
        params = {"product_id": product_id}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
        GROUP BY i.id, i.name, og.name
        ORDER BY times_added DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    async def execute(self, query: QueryRequest) -> list[dict]:
        sql, params = self._build_sql_query(query)
        logger.info(f"Executando análise de customizações: {sql[:100]}...")
        result = await run_in_threadpool(self.db_repo.execute_query, sql, params)
        return result

