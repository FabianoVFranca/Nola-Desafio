import logging
from fastapi.concurrency import run_in_threadpool
from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class StockStrategy(ReportStrategy):
    """
    Estratégia para consultas de estoque de produtos.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Stock: cache de 10 minutos (600s)."""
        return 600
    
    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        select_clauses = []
        params = {}
        safe_filters = query.filters or {}

        for dim in query.dimensions:
            if dim == "loja":
                select_clauses.append("s.name AS loja")
            elif dim == "produto":
                select_clauses.append("p.name AS produto")
            elif dim == "tipo_loja":
                select_clauses.append("sb.name AS tipo_loja")
            else:
                raise ValueError(f"Dimensão não suportada: {dim}")

        is_product_dimension = "produto" in query.dimensions
        is_store_dimension = "loja" in query.dimensions
        
        for metric in query.metrics:
            if metric == "quantidade":
                if is_product_dimension and is_store_dimension:
                    select_clauses.append("ps.quantity AS quantidade")
                elif is_product_dimension:
                    select_clauses.append("SUM(ps.quantity) AS quantidade")
                else:
                    select_clauses.append("SUM(ps.quantity) AS quantidade")
            elif metric == "quantidade_media":
                select_clauses.append("AVG(ps.quantity) AS quantidade_media")
            elif metric == "estoque_baixo":
                select_clauses.append("COUNT(CASE WHEN ps.quantity <= ps.min_stock THEN 1 END) AS estoque_baixo")
            elif metric == "total_produtos":
                select_clauses.append("COUNT(DISTINCT ps.product_id) AS total_produtos")
            else:
                raise ValueError(f"Métrica não suportada: {metric}")

        sql = "SELECT "
        sql += ", ".join(select_clauses)
        sql += """
            FROM product_stock ps
            JOIN products p ON ps.product_id = p.id
            JOIN stores s ON ps.store_id = s.id
            JOIN sub_brands sb ON s.sub_brand_id = sb.id
            WHERE 1=1
        """

        if "store_id" in safe_filters:
            sql += " AND ps.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = safe_filters["store_id"]

        if "sub_brand_id" in safe_filters:
            sql += " AND s.sub_brand_id = ANY(%(sub_brand_ids)s)"
            params["sub_brand_ids"] = safe_filters["sub_brand_id"]

        if query.dimensions:
            group_by_clauses = []
            for dim in query.dimensions:
                if dim == "loja":
                    group_by_clauses.append("s.name")
                elif dim == "produto":
                    group_by_clauses.append("p.name")
                    if is_product_dimension and is_store_dimension and "quantidade" in query.metrics:
                        group_by_clauses.append("ps.quantity")
                        group_by_clauses.append("ps.product_id")
                        group_by_clauses.append("ps.store_id")
                elif dim == "tipo_loja":
                    group_by_clauses.append("sb.name")
            if group_by_clauses:
                sql += f" GROUP BY {', '.join(group_by_clauses)}"

        if query.order_by:
            order_key = list(query.order_by.keys())[0]
            direction = query.order_by[order_key].upper()
            if direction not in ['ASC', 'DESC']:
                direction = 'ASC'
            
            if order_key in query.metrics:
                sql += f" ORDER BY {order_key} {direction}"
            elif order_key in query.dimensions:
                if order_key == "loja":
                    sql += f" ORDER BY s.name {direction}"
                elif order_key == "produto":
                    sql += f" ORDER BY p.name {direction}"
                elif order_key == "tipo_loja":
                    sql += f" ORDER BY sb.name {direction}"
            else:
                if query.metrics:
                    sql += f" ORDER BY {query.metrics[0]} {direction}"

        sql += " LIMIT %(limit)s"
        params["limit"] = query.limit or 100

        logger.info(f"SQL Gerado (Stock): {sql}")
        return sql, params

    async def execute(self, query: QueryRequest) -> list:
        logger.info("Executando StockStrategy...")
        try:
            sql_query, params = self._build_sql_query(query)
        except ValueError as e:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail=str(e))
        
        result = await run_in_threadpool(
            self.db_repo.execute_query,
            sql_query=sql_query,
            params=params
        )
        return result

