import logging
from fastapi.concurrency import run_in_threadpool
from datetime import datetime, timedelta

from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class DemandForecastStrategy(ReportStrategy):
    """
    Estratégia para previsão de demanda.
    Usa métodos simples baseados em tendências temporais: média móvel, tendência linear, sazonalidade.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Demand Forecast: cache de 1 hora (3600s) - previsões mudam menos frequentemente."""
        return 3600

    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        analysis_type = filters.get("analysis_type", "simple_trend")
        
        if analysis_type == "simple_trend":
            return self._build_simple_trend_query(query)
        elif analysis_type == "moving_average":
            return self._build_moving_average_query(query)
        elif analysis_type == "seasonal":
            return self._build_seasonal_query(query)
        elif analysis_type == "by_product":
            return self._build_by_product_query(query)
        else:
            return self._build_simple_trend_query(query)

    def _build_simple_trend_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        forecast_days = filters.get("forecast_days", 7)
        
        sql = """
        WITH historical_data AS (
            SELECT 
                DATE(s.created_at) AS date,
                COUNT(*) AS sales_count,
                SUM(s.total_amount) AS revenue,
                AVG(s.total_amount) AS avg_ticket
            FROM sales s
            WHERE s.sale_status_desc = 'COMPLETED'
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        else:
            end_date = datetime.now()
            start_date = end_date - timedelta(days=90)
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = start_date
            params["end_date"] = end_date
        
        if filters.get("store_id"):
            sql += " AND s.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = filters["store_id"]
        
        if filters.get("channel_id"):
            sql += " AND s.channel_id = ANY(%(channel_ids)s)"
            params["channel_ids"] = filters["channel_id"]
        
        sql += """
            GROUP BY DATE(s.created_at)
        ),
        trend_analysis AS (
            SELECT 
                date,
                sales_count,
                revenue,
                avg_ticket,
                ROW_NUMBER() OVER (ORDER BY date) AS day_number,
                AVG(sales_count) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma7_sales,
                AVG(revenue) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma7_revenue
            FROM historical_data
        ),
        linear_regression AS (
            SELECT 
                AVG(day_number) AS avg_day,
                AVG(sales_count) AS avg_sales,
                AVG(revenue) AS avg_revenue,
                SUM((day_number - AVG(day_number) OVER ()) * (sales_count - AVG(sales_count) OVER ())) / 
                NULLIF(SUM(POWER(day_number - AVG(day_number) OVER (), 2)), 0) AS slope_sales,
                SUM((day_number - AVG(day_number) OVER ()) * (revenue - AVG(revenue) OVER ())) / 
                NULLIF(SUM(POWER(day_number - AVG(day_number) OVER (), 2)), 0) AS slope_revenue,
                MAX(day_number) AS max_day
            FROM trend_analysis
        ),
        forecast_data AS (
            SELECT 
                forecast_day,
                lr.avg_sales + lr.slope_sales * (lr.max_day + forecast_day) AS forecast_sales,
                lr.avg_revenue + lr.slope_revenue * (lr.max_day + forecast_day) AS forecast_revenue
            FROM linear_regression lr
            CROSS JOIN generate_series(1, %(forecast_days)s) AS forecast_day
        )
        SELECT 
            'historical' AS data_type,
            date::text AS date,
            sales_count,
            revenue,
            avg_ticket,
            COALESCE(ma7_sales, 0) AS ma7_sales,
            COALESCE(ma7_revenue, 0) AS ma7_revenue
        FROM trend_analysis
        UNION ALL
        SELECT 
            'forecast' AS data_type,
            (CURRENT_DATE + forecast_day)::text AS date,
            NULL AS sales_count,
            NULL AS revenue,
            NULL AS avg_ticket,
            COALESCE(forecast_sales, 0) AS ma7_sales,
            COALESCE(forecast_revenue, 0) AS ma7_revenue
        FROM forecast_data
        ORDER BY data_type, date
        """
        params["forecast_days"] = forecast_days
        
        return sql, params

    def _build_moving_average_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        forecast_days = filters.get("forecast_days", 7)
        window_size = filters.get("window_size", 7)
        
        sql = """
        WITH daily_data AS (
            SELECT 
                DATE(s.created_at) AS date,
                COUNT(*) AS sales_count,
                SUM(s.total_amount) AS revenue,
                AVG(s.total_amount) AS avg_ticket
            FROM sales s
            WHERE s.sale_status_desc = 'COMPLETED'
        """
        
        params = {"forecast_days": forecast_days, "window_size": window_size}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        else:
            end_date = datetime.now()
            start_date = end_date - timedelta(days=60)
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = start_date
            params["end_date"] = end_date
        
        if filters.get("store_id"):
            sql += " AND s.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = filters["store_id"]
        
        window_size_param = window_size
        sql += f"""
            GROUP BY DATE(s.created_at)
        ),
        moving_averages AS (
            SELECT 
                date,
                sales_count,
                revenue,
                avg_ticket,
                AVG(sales_count) OVER (ORDER BY date ROWS BETWEEN {window_size - 1} PRECEDING AND CURRENT ROW) AS ma_sales,
                AVG(revenue) OVER (ORDER BY date ROWS BETWEEN {window_size - 1} PRECEDING AND CURRENT ROW) AS ma_revenue
            FROM daily_data
        ),
        last_values AS (
            SELECT 
                MAX(date) AS last_date,
                AVG(ma_sales) AS forecast_sales,
                AVG(ma_revenue) AS forecast_revenue
            FROM moving_averages
            WHERE date >= (SELECT MAX(date) - INTERVAL '{window_size_param} days' FROM moving_averages)
        ),
        forecast_days AS (
            SELECT generate_series(1, %(forecast_days)s) AS forecast_day
        )
        SELECT 
            'historical' AS data_type,
            date::text AS date,
            sales_count,
            revenue,
            avg_ticket,
            COALESCE(ma_sales, 0) AS ma_sales,
            COALESCE(ma_revenue, 0) AS ma_revenue
        FROM moving_averages
        UNION ALL
        SELECT 
            'forecast' AS data_type,
            (lv.last_date + fd.forecast_day)::text AS date,
            NULL AS sales_count,
            NULL AS revenue,
            NULL AS avg_ticket,
            COALESCE(lv.forecast_sales, 0) AS ma_sales,
            COALESCE(lv.forecast_revenue, 0) AS ma_revenue
        FROM last_values lv
        CROSS JOIN forecast_days fd
        ORDER BY data_type, date
        """
        
        return sql, params

    def _build_seasonal_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        forecast_days = filters.get("forecast_days", 7)
        
        sql = """
        WITH daily_data AS (
            SELECT 
                DATE(s.created_at) AS date,
                EXTRACT(DOW FROM s.created_at) AS day_of_week,
                EXTRACT(HOUR FROM s.created_at) AS hour_of_day,
                COUNT(*) AS sales_count,
                SUM(s.total_amount) AS revenue
            FROM sales s
            WHERE s.sale_status_desc = 'COMPLETED'
        """
        
        params = {"forecast_days": forecast_days}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        else:
            end_date = datetime.now()
            start_date = end_date - timedelta(days=90)
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = start_date
            params["end_date"] = end_date
        
        sql += """
            GROUP BY DATE(s.created_at), EXTRACT(DOW FROM s.created_at), EXTRACT(HOUR FROM s.created_at)
        ),
        seasonal_patterns AS (
            SELECT 
                day_of_week,
                hour_of_day,
                AVG(sales_count) AS avg_sales,
                AVG(revenue) AS avg_revenue,
                COUNT(*) AS occurrences
            FROM daily_data
            GROUP BY day_of_week, hour_of_day
        ),
        base_forecast AS (
            SELECT 
                AVG(sales_count) AS base_sales,
                AVG(revenue) AS base_revenue
            FROM daily_data
        ),
        forecast_days AS (
            SELECT generate_series(1, %(forecast_days)s) AS forecast_day
        )
        SELECT 
            'historical' AS data_type,
            date::text AS date,
            sales_count,
            revenue,
            NULL AS avg_ticket,
            NULL AS ma_sales,
            NULL AS ma_revenue
        FROM daily_data
        UNION ALL
        SELECT 
            'forecast' AS data_type,
            (CURRENT_DATE + fd.forecast_day)::text AS date,
            ROUND(bf.base_sales * (1 + sp.avg_sales / NULLIF(bf.base_sales, 0) - 1)) AS sales_count,
            bf.base_revenue * (1 + sp.avg_revenue / NULLIF(bf.base_revenue, 0) - 1) AS revenue,
            NULL AS avg_ticket,
            NULL AS ma_sales,
            NULL AS ma_revenue
        FROM base_forecast bf
        CROSS JOIN seasonal_patterns sp
        CROSS JOIN forecast_days fd
        WHERE EXTRACT(DOW FROM (CURRENT_DATE + fd.forecast_day)) = sp.day_of_week
        ORDER BY data_type, date
        """
        
        return sql, params

    def _build_by_product_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        forecast_days = filters.get("forecast_days", 7)
        product_id = filters.get("product_id")
        
        if not product_id:
            return "SELECT NULL LIMIT 0", {}
        
        sql = """
        WITH product_daily_data AS (
            SELECT 
                DATE(s.created_at) AS date,
                COUNT(*) AS sales_count,
                SUM(ps.quantity) AS quantity_sold,
                AVG(ps.total_price) AS avg_price
            FROM sales s
            JOIN product_sales ps ON ps.sale_id = s.id
            WHERE s.sale_status_desc = 'COMPLETED'
            AND ps.product_id = %(product_id)s
        """
        
        params = {"forecast_days": forecast_days, "product_id": product_id}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        else:
            end_date = datetime.now()
            start_date = end_date - timedelta(days=60)
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = start_date
            params["end_date"] = end_date
        
        sql += """
            GROUP BY DATE(s.created_at)
        ),
        trend AS (
            SELECT 
                date,
                sales_count,
                quantity_sold,
                avg_price,
                ROW_NUMBER() OVER (ORDER BY date) AS day_number,
                AVG(quantity_sold) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma7_quantity
            FROM product_daily_data
        ),
        linear_trend AS (
            SELECT 
                AVG(day_number) AS avg_day,
                AVG(quantity_sold) AS avg_quantity,
                SUM((day_number - AVG(day_number) OVER ()) * (quantity_sold - AVG(quantity_sold) OVER ())) / 
                NULLIF(SUM(POWER(day_number - AVG(day_number) OVER (), 2)), 0) AS slope,
                MAX(day_number) AS max_day
            FROM trend
        ),
        forecast_days AS (
            SELECT generate_series(1, %(forecast_days)s) AS forecast_day
        )
        SELECT 
            'historical' AS data_type,
            date::text AS date,
            sales_count,
            quantity_sold AS revenue,
            avg_price AS avg_ticket,
            COALESCE(ma7_quantity, 0) AS ma_sales,
            NULL AS ma_revenue
        FROM trend
        UNION ALL
        SELECT 
            'forecast' AS data_type,
            (CURRENT_DATE + fd.forecast_day)::text AS date,
            NULL AS sales_count,
            NULL AS revenue,
            NULL AS avg_ticket,
            COALESCE(lt.avg_quantity + lt.slope * (lt.max_day + fd.forecast_day), 0) AS ma_sales,
            NULL AS ma_revenue
        FROM linear_trend lt
        CROSS JOIN forecast_days fd
        ORDER BY data_type, date
        """
        
        return sql, params

    async def execute(self, query: QueryRequest) -> list[dict]:
        sql, params = self._build_sql_query(query)
        logger.info(f"Executando previsão de demanda: {sql[:100]}...")
        result = await run_in_threadpool(self.db_repo.execute_query, sql, params)
        return result

