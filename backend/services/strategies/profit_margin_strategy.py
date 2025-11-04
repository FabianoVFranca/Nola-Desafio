import logging
from fastapi.concurrency import run_in_threadpool
from datetime import datetime
from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class ProfitMarginStrategy(ReportStrategy):
    """
    Estratégia para consultas de margem de lucro.
    Retorna dados formatados para gráficos.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Profit Margin: cache de 5 minutos (300s)."""
        return 300
    
    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        """
        Constrói query SQL para margem de lucro baseado nas dimensões e filtros.
        """
        select_clauses = []
        params = {}
        safe_filters = query.filters or {}

        # Adiciona dimensões ao SELECT
        for dim in query.dimensions:
            if dim == "loja":
                select_clauses.append("st.name AS loja")
            elif dim == "canal":
                select_clauses.append("c.name AS canal")
            elif dim == "mes":
                select_clauses.append("TO_CHAR(s.created_at, 'YYYY-MM') AS mes")
            elif dim == "dia":
                select_clauses.append("DATE(s.created_at) AS dia")
            else:
                raise ValueError(f"Dimensão não suportada: {dim}")

        needs_cmv_calculation = False
        for metric in query.metrics:
            if metric == "cmv_total" or metric == "lucro_total" or metric == "margem_percentual":
                needs_cmv_calculation = True
                break
        
        if needs_cmv_calculation:
            # Subquery para calcular CMV por venda
            cmv_subquery = """
                (SELECT COALESCE(SUM(ps.quantity * COALESCE(p.cost, 0)), 0) +
                    COALESCE((SELECT SUM(ips.quantity * COALESCE(i.cost, 0)) 
                             FROM item_product_sales ips
                             JOIN items i ON ips.item_id = i.id
                             JOIN product_sales ps2 ON ips.product_sale_id = ps2.id
                             WHERE ps2.sale_id = s.id), 0) +
                    COALESCE((SELECT SUM(iips.quantity * COALESCE(i2.cost, 0))
                             FROM item_item_product_sales iips
                             JOIN items i2 ON iips.item_id = i2.id
                             JOIN item_product_sales ips2 ON iips.item_product_sale_id = ips2.id
                             JOIN product_sales ps3 ON ips2.product_sale_id = ps3.id
                             WHERE ps3.sale_id = s.id), 0)
                FROM product_sales ps
                JOIN products p ON ps.product_id = p.id
                WHERE ps.sale_id = s.id)
            """
        
        for metric in query.metrics:
            if metric == "receita_total":
                select_clauses.append("SUM(s.total_amount) AS receita_total")
            elif metric == "cmv_total":
                select_clauses.append(f"SUM({cmv_subquery}) AS cmv_total")
            elif metric == "lucro_total":
                select_clauses.append(f"SUM(s.total_amount - {cmv_subquery}) AS lucro_total")
            elif metric == "margem_percentual":
                select_clauses.append(
                    f"CASE WHEN SUM(s.total_amount) > 0 "
                    f"THEN ((SUM(s.total_amount - {cmv_subquery}) / SUM(s.total_amount)) * 100) "
                    f"ELSE 0 END AS margem_percentual"
                )
            else:
                raise ValueError(f"Métrica não suportada: {metric}")

        # Construção da query base
        sql = "SELECT "
        sql += ", ".join(select_clauses)
        sql += "\nFROM sales s\n"
        
        # JOINs necessários
        joins = []
        if "loja" in query.dimensions or "store_id" in safe_filters:
            joins.append("JOIN stores st ON s.store_id = st.id")
        
        if "canal" in query.dimensions or "channel_id" in safe_filters:
            joins.append("JOIN channels c ON s.channel_id = c.id")
        
        if joins:
            sql += " ".join(joins) + "\n"
        
        sql += "WHERE s.sale_status_desc = 'COMPLETED'\n"

        # Filtros de data
        if "dateRange" in safe_filters:
            sql += " AND s.created_at >= %(start_date)s AND s.created_at <= %(end_date)s"
            params["start_date"] = safe_filters["dateRange"]["start"]
            params["end_date"] = safe_filters["dateRange"]["end"]

        # Filtros de loja
        if "store_id" in safe_filters:
            sql += " AND s.store_id = ANY(%(store_ids)s)"
            params["store_ids"] = safe_filters["store_id"]

        # Filtros de canal
        if "channel_id" in safe_filters:
            sql += " AND s.channel_id = ANY(%(channel_ids)s)"
            params["channel_ids"] = safe_filters["channel_id"]

        # GROUP BY baseado nas dimensões
        if query.dimensions:
            group_by_clauses = []
            for dim in query.dimensions:
                if dim == "loja":
                    group_by_clauses.append("st.name")
                elif dim == "canal":
                    group_by_clauses.append("c.name")
                elif dim == "mes":
                    group_by_clauses.append("TO_CHAR(s.created_at, 'YYYY-MM')")
                elif dim == "dia":
                    group_by_clauses.append("DATE(s.created_at)")
            if group_by_clauses:
                sql += f" GROUP BY {', '.join(group_by_clauses)}\n"

        # ORDER BY
        if query.order_by:
            order_key = list(query.order_by.keys())[0]
            direction = query.order_by[order_key].upper()
            if direction not in ['ASC', 'DESC']:
                direction = 'ASC'
            
            # Verifica se a chave está nas métricas ou dimensões selecionadas
            if order_key in query.metrics:
                if query.dimensions:
                    sql += f" ORDER BY {order_key} {direction}"
                else:
                    # Sem dimensões, usa expressão agregada
                    if order_key == "cmv_total" or order_key == "lucro_total" or order_key == "margem_percentual":
                        # Para métricas que dependem de CMV, usa a subquery
                        sql += f" ORDER BY {order_key} {direction}"
                    else:
                        sql += f" ORDER BY {order_key} {direction}"
            elif order_key in query.dimensions:
                dim_map = {
                    "loja": "st.name",
                    "canal": "c.name",
                    "mes": "TO_CHAR(s.created_at, 'YYYY-MM')",
                    "dia": "DATE(s.created_at)"
                }
                if order_key in dim_map:
                    sql += f" ORDER BY {dim_map[order_key]} {direction}"
            else:
                # Fallback: usa primeira métrica
                if query.metrics:
                    first_metric = query.metrics[0]
                    if query.dimensions:
                        sql += f" ORDER BY {first_metric} {direction}"
                    else:
                        # Para métricas sem dimensões, não precisa de ORDER BY especial
                        sql += f" ORDER BY {first_metric} {direction}"

        sql += " LIMIT %(limit)s"
        params["limit"] = query.limit or 100

        logger.info(f"SQL Gerado (Profit Margin): {sql}")
        return sql, params

    async def execute(self, query: QueryRequest) -> list:
        logger.info("Executando ProfitMarginStrategy...")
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

