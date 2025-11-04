import logging
from fastapi.concurrency import run_in_threadpool
from datetime import datetime, timedelta

from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class CustomerJourneyStrategy(ReportStrategy):
    """
    Estratégia para análise de jornada do cliente.
    RFM (Recency, Frequency, Monetary), CLV, retenção, frequência.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Customer Journey: cache de 30 minutos (1800s)."""
        return 1800

    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        analysis_type = filters.get("analysis_type", "rfm")
        
        if analysis_type == "rfm":
            return self._build_rfm_query(query)
        elif analysis_type == "clv":
            return self._build_clv_query(query)
        elif analysis_type == "retention":
            return self._build_retention_query(query)
        elif analysis_type == "frequency":
            return self._build_frequency_query(query)
        else:
            return self._build_rfm_query(query)

    def _build_rfm_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 100
        
        sql = """
        WITH customer_metrics AS (
            SELECT 
                s.customer_id,
                c.customer_name,
                c.email,
                MAX(s.created_at) AS last_purchase_date,
                COUNT(DISTINCT s.id) AS frequency,
                SUM(s.total_amount) AS monetary_value,
                EXTRACT(EPOCH FROM (NOW() - MAX(s.created_at))) / 86400 AS recency_days
            FROM sales s
            JOIN customers c ON c.id = s.customer_id
            WHERE s.sale_status_desc = 'COMPLETED'
            AND s.customer_id IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
            GROUP BY s.customer_id, c.customer_name, c.email
        ),
        rfm_scores AS (
            SELECT 
                *,
                CASE 
                    WHEN recency_days <= 30 THEN 5
                    WHEN recency_days <= 60 THEN 4
                    WHEN recency_days <= 90 THEN 3
                    WHEN recency_days <= 180 THEN 2
                    ELSE 1
                END AS recency_score,
                CASE 
                    WHEN frequency >= 20 THEN 5
                    WHEN frequency >= 10 THEN 4
                    WHEN frequency >= 5 THEN 3
                    WHEN frequency >= 2 THEN 2
                    ELSE 1
                END AS frequency_score,
                CASE 
                    WHEN monetary_value >= 5000 THEN 5
                    WHEN monetary_value >= 2000 THEN 4
                    WHEN monetary_value >= 1000 THEN 3
                    WHEN monetary_value >= 500 THEN 2
                    ELSE 1
                END AS monetary_score
            FROM customer_metrics
        )
        SELECT 
            customer_id,
            customer_name,
            email,
            last_purchase_date,
            frequency,
            monetary_value,
            recency_days,
            recency_score,
            frequency_score,
            monetary_score,
            recency_score::text || frequency_score::text || monetary_score::text AS rfm_segment,
            CASE 
                WHEN recency_score >= 4 AND frequency_score >= 4 AND monetary_score >= 4 THEN 'Champions'
                WHEN recency_score >= 3 AND frequency_score >= 3 AND monetary_score >= 3 THEN 'Loyal Customers'
                WHEN recency_score >= 3 AND frequency_score <= 2 THEN 'Potential Loyalists'
                WHEN recency_score <= 2 AND frequency_score >= 3 THEN 'At Risk'
                WHEN recency_score <= 2 AND frequency_score <= 2 AND monetary_score >= 3 THEN 'Cannot Lose Them'
                WHEN recency_score <= 2 AND frequency_score <= 2 AND monetary_score <= 2 THEN 'Lost'
                ELSE 'Need Attention'
            END AS segment_name
        FROM rfm_scores
        ORDER BY monetary_value DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_clv_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        limit = query.limit or 100
        
        sql = """
        WITH customer_lifetime AS (
            SELECT 
                s.customer_id,
                c.customer_name,
                c.email,
                MIN(s.created_at) AS first_purchase_date,
                MAX(s.created_at) AS last_purchase_date,
                COUNT(DISTINCT s.id) AS total_purchases,
                SUM(s.total_amount) AS total_revenue,
                AVG(s.total_amount) AS avg_order_value,
                EXTRACT(EPOCH FROM (MAX(s.created_at) - MIN(s.created_at))) / 86400 AS customer_lifetime_days
            FROM sales s
            JOIN customers c ON c.id = s.customer_id
            WHERE s.sale_status_desc = 'COMPLETED'
            AND s.customer_id IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
            GROUP BY s.customer_id, c.customer_name, c.email
        )
        SELECT 
            customer_id,
            customer_name,
            email,
            first_purchase_date,
            last_purchase_date,
            total_purchases,
            total_revenue AS clv,
            avg_order_value,
            customer_lifetime_days,
            CASE 
                WHEN customer_lifetime_days > 0 
                THEN ROUND(total_revenue / (customer_lifetime_days / 30.0), 2)
                ELSE total_revenue
            END AS monthly_value,
            CASE 
                WHEN customer_lifetime_days > 0 AND total_purchases > 0
                THEN ROUND(customer_lifetime_days / total_purchases, 0)
                ELSE NULL
            END AS days_between_purchases
        FROM customer_lifetime
        ORDER BY clv DESC
        LIMIT %(limit)s
        """
        params["limit"] = limit
        
        return sql, params

    def _build_retention_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        cohort_months = filters.get("cohort_months", 6)
        
        sql = """
        WITH customer_cohorts AS (
            SELECT 
                s.customer_id,
                DATE_TRUNC('month', MIN(s.created_at)) AS cohort_month,
                DATE_TRUNC('month', s.created_at) AS purchase_month,
                COUNT(DISTINCT s.id) AS purchases_in_month
            FROM sales s
            WHERE s.sale_status_desc = 'COMPLETED'
            AND s.customer_id IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += f"""
            GROUP BY s.customer_id, DATE_TRUNC('month', s.created_at)
        )
        SELECT 
            cohort_month,
            purchase_month,
            EXTRACT(MONTH FROM AGE(purchase_month, cohort_month)) AS period_number,
            COUNT(DISTINCT customer_id) AS active_customers,
            COUNT(DISTINCT customer_id) FILTER (WHERE period_number = 0) AS cohort_size
        FROM customer_cohorts
        GROUP BY cohort_month, purchase_month, period_number
        ORDER BY cohort_month DESC, period_number
        """
        
        return sql, params

    def _build_frequency_query(self, query: QueryRequest) -> tuple[str, dict]:
        filters = query.filters or {}
        
        sql = """
        SELECT 
            frequency_bucket,
            COUNT(*) AS customer_count,
            SUM(total_revenue) AS total_revenue,
            AVG(total_revenue) AS avg_revenue
        FROM (
            SELECT 
                s.customer_id,
                COUNT(DISTINCT s.id) AS purchase_count,
                CASE 
                    WHEN COUNT(DISTINCT s.id) = 1 THEN '1x'
                    WHEN COUNT(DISTINCT s.id) BETWEEN 2 AND 3 THEN '2-3x'
                    WHEN COUNT(DISTINCT s.id) BETWEEN 4 AND 10 THEN '4-10x'
                    WHEN COUNT(DISTINCT s.id) BETWEEN 11 AND 20 THEN '11-20x'
                    ELSE '20+x'
                END AS frequency_bucket,
                SUM(s.total_amount) AS total_revenue
            FROM sales s
            WHERE s.sale_status_desc = 'COMPLETED'
            AND s.customer_id IS NOT NULL
        """
        
        params = {}
        
        if filters.get("dateRange"):
            date_range = filters["dateRange"]
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = date_range.get("start")
            params["end_date"] = date_range.get("end")
        
        sql += """
            GROUP BY s.customer_id
        ) sub
        GROUP BY frequency_bucket
        ORDER BY 
            CASE frequency_bucket
                WHEN '1x' THEN 1
                WHEN '2-3x' THEN 2
                WHEN '4-10x' THEN 3
                WHEN '11-20x' THEN 4
                WHEN '20+x' THEN 5
            END
        """
        
        return sql, params

    async def execute(self, query: QueryRequest) -> list[dict]:
        sql, params = self._build_sql_query(query)
        logger.info(f"Executando análise de jornada do cliente: {sql[:100]}...")
        result = await run_in_threadpool(self.db_repo.execute_query, sql, params)
        return result

