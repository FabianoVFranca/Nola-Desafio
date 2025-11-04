import logging
from fastapi.concurrency import run_in_threadpool

from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class MarketBasketAnalysisStrategy(ReportStrategy):
    """
    Estratégia para análise de Market Basket (combinações de produtos).
    Identifica produtos frequentemente comprados juntos.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Market Basket Analysis: cache de 15 minutos (900s)."""
        return 900

    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        analysis_type = filters.get("analysis_type", "product_pairs")
        
        if analysis_type == "product_pairs":
            return self._build_product_pairs_query(query)
        elif analysis_type == "top_combinations":
            return self._build_top_combinations_query(query)
        elif analysis_type == "basket_size":
            return self._build_basket_size_query(query)
        else:
            return self._build_product_pairs_query(query)

    def _build_product_pairs_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        min_support = filters.get("min_support", 10)
        
        sql = """
        WITH product_pairs AS (
            SELECT 
                ps1.product_id AS product1_id,
                p1.name AS product1_name,
                ps2.product_id AS product2_id,
                p2.name AS product2_name,
                COUNT(DISTINCT ps1.sale_id) AS pair_count
            FROM product_sales ps1
            JOIN product_sales ps2 ON ps1.sale_id = ps2.sale_id
            JOIN products p1 ON p1.id = ps1.product_id
            JOIN products p2 ON p2.id = ps2.product_id
            JOIN sales s ON s.id = ps1.sale_id
            WHERE ps1.product_id < ps2.product_id
            AND s.sale_status_desc = 'COMPLETED'
        """
        
        params = {"min_support": min_support}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        if filters.get("store_id"):
            sql += " AND s.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = filters["store_id"]
        
        sql += """
            GROUP BY ps1.product_id, p1.name, ps2.product_id, p2.name
        ),
        product1_counts AS (
            SELECT 
                product_id,
                COUNT(DISTINCT sale_id) AS total_sales
            FROM product_sales ps
            JOIN sales s ON s.id = ps.sale_id
            WHERE s.sale_status_desc = 'COMPLETED'
        """
        
        if filters.get("dateRange"):
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
        
        sql += """
            GROUP BY product_id
        )
        SELECT 
            pp.product1_id,
            pp.product1_name,
            pp.product2_id,
            pp.product2_name,
            pp.pair_count,
            p1c.total_sales AS product1_total_sales,
            ROUND(100.0 * pp.pair_count / NULLIF(p1c.total_sales, 0), 2) AS confidence_percentage
        FROM product_pairs pp
        JOIN product1_counts p1c ON p1c.product_id = pp.product1_id
        WHERE pp.pair_count >= %(min_support)s
        ORDER BY pp.pair_count DESC, confidence_percentage DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_top_combinations_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 50
        min_items = filters.get("min_items", 2)
        max_items = filters.get("max_items", 5)
        
        sql = """
        WITH sale_products AS (
            SELECT 
                s.id AS sale_id,
                array_agg(p.name ORDER BY p.name) AS product_names,
                COUNT(*) AS product_count
            FROM sales s
            JOIN product_sales ps ON ps.sale_id = s.id
            JOIN products p ON p.id = ps.product_id
            WHERE s.sale_status_desc = 'COMPLETED'
        """
        
        params = {"min_items": min_items, "max_items": max_items}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
            GROUP BY s.id
            HAVING COUNT(*) >= %(min_items)s AND COUNT(*) <= %(max_items)s
        )
        SELECT 
            array_to_string(product_names, ', ') AS product_names,
            product_count,
            COUNT(*) AS combination_count,
            SUM(s.total_amount) AS total_revenue,
            AVG(s.total_amount) AS avg_order_value
        FROM sale_products sp
        JOIN sales s ON s.id = sp.sale_id
        GROUP BY product_names, product_count
        ORDER BY combination_count DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_basket_size_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        
        sql = """
        SELECT 
            COUNT(DISTINCT ps.product_id) AS basket_size,
            COUNT(*) AS sale_count,
            SUM(s.total_amount) AS total_revenue,
            AVG(s.total_amount) AS avg_order_value
        FROM sales s
        JOIN product_sales ps ON ps.sale_id = s.id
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
        
        sql += """
        GROUP BY s.id
        ORDER BY basket_size
        """
        
        return sql, params

    async def execute(self, query: QueryRequest) -> list[dict]:
        sql, params = self._build_sql_query(query)
        logger.info(f"Executando análise de market basket: {sql[:100]}...")
        result = await run_in_threadpool(self.db_repo.execute_query, sql, params)
        return result

