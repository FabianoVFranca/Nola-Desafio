import logging
from fastapi.concurrency import run_in_threadpool
from typing import Dict, List
from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)


class KpiSummaryStrategy(ReportStrategy):
    """
    Estratégia para relatórios de KPIs (Key Performance Indicators).
    Utiliza Materialized View para performance otimizada.
    """
    
    DIMENSION_SQL_MAP: Dict[str, str] = {
        "hora": "mv.hora AS hora",
        "loja": "s.name AS loja",
        "canal": "c.name AS canal",
        "mes": "TO_CHAR(mv.hora, 'YYYY-MM') AS mes",
        "tipo_loja": "sb.name AS tipo_loja",
    }
    
    METRIC_SQL_MAP: Dict[str, str] = {
        "faturamento_total": "SUM(mv.faturamento_total) AS faturamento_total",
        "total_de_vendas": "SUM(mv.total_de_vendas) AS total_de_vendas",
        "ticket_medio": "SUM(mv.faturamento_total) / NULLIF(SUM(mv.total_de_vendas), 0) AS ticket_medio",
        "tempo_medio_preparo_s": "SUM(mv.tempo_total_preparo_s) / NULLIF(SUM(mv.vendas_com_tempo_preparo), 0) AS tempo_medio_preparo_s",
        "tempo_medio_entrega_s": "SUM(mv.tempo_total_entrega_s) / NULLIF(SUM(mv.vendas_com_tempo_entrega), 0) AS tempo_medio_entrega_s",
    }
    
    GROUP_BY_MAP: Dict[str, str] = {
        "hora": "mv.hora",
        "loja": "s.name",
        "canal": "c.name",
        "mes": "TO_CHAR(mv.hora, 'YYYY-MM')",
        "tipo_loja": "sb.name",
    }
    
    ORDER_BY_DIMENSION_MAP: Dict[str, str] = {
        "hora": "mv.hora",
        "loja": "s.name",
        "canal": "c.name",
        "mes": "TO_CHAR(mv.hora, 'YYYY-MM')",
        "tipo_loja": "sb.name",
    }
    
    ORDER_BY_METRIC_MAP: Dict[str, str] = {
        "faturamento_total": "SUM(mv.faturamento_total)",
        "total_de_vendas": "SUM(mv.total_de_vendas)",
        "ticket_medio": "SUM(mv.faturamento_total) / NULLIF(SUM(mv.total_de_vendas), 0)",
        "tempo_medio_preparo_s": "SUM(mv.tempo_total_preparo_s) / NULLIF(SUM(mv.vendas_com_tempo_preparo), 0)",
        "tempo_medio_entrega_s": "SUM(mv.tempo_total_entrega_s) / NULLIF(SUM(mv.vendas_com_tempo_entrega), 0)",
    }
    
    @property
    def cache_ttl_seconds(self) -> int:
        """KPI Summary: cache de 5 minutos (300s) - dados atualizados frequentemente."""
        return 300
    
    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo
        self.materialized_view_name = "mv_kpi_summary_hourly"

    def _build_select_clauses(self, query: QueryRequest) -> List[str]:
        """Constrói as cláusulas SELECT baseadas em dimensões e métricas."""
        select_clauses = []
        
        for dimension in query.dimensions:
            if dimension not in self.DIMENSION_SQL_MAP:
                raise ValueError(f"Dimensão não suportada: {dimension}")
            select_clauses.append(self.DIMENSION_SQL_MAP[dimension])
        
        for metric in query.metrics:
            if metric not in self.METRIC_SQL_MAP:
                raise ValueError(f"Métrica não suportada: {metric}")
            select_clauses.append(self.METRIC_SQL_MAP[metric])
        
        return select_clauses
    
    def _build_joins(self, query: QueryRequest, filters: dict) -> str:
        """Constrói as cláusulas JOIN necessárias baseadas em dimensões e filtros."""
        joins = []
        needs_stores_join = (
            "loja" in query.dimensions or
            "tipo_loja" in query.dimensions or
            "sub_brand_id" in filters
        )
        
        if needs_stores_join:
            joins.append("JOIN stores s ON mv.store_id = s.id")
            if "tipo_loja" in query.dimensions:
                joins.append("JOIN sub_brands sb ON s.sub_brand_id = sb.id")
        
        if "canal" in query.dimensions:
            joins.append("JOIN channels c ON mv.channel_id = c.id")
        
        return " " + " ".join(joins) if joins else ""
    
    def _build_where_clauses(self, filters: dict, params: dict) -> str:
        """Constrói as cláusulas WHERE baseadas nos filtros."""
        where_clauses = ["mv.sale_status_desc = 'COMPLETED'"]
        
        if "dateRange" in filters:
            where_clauses.append("mv.hora >= %(start_date)s AND mv.hora <= %(end_date)s")
            params["start_date"] = filters["dateRange"]["start"]
            params["end_date"] = filters["dateRange"]["end"]
        
        if "store_id" in filters:
            where_clauses.append("mv.store_id = ANY(%(store_ids)s)")
            params["store_ids"] = filters["store_id"]
        
        if "channel_id" in filters:
            where_clauses.append("mv.channel_id = ANY(%(channel_ids)s)")
            params["channel_ids"] = filters["channel_id"]
        
        if "sub_brand_id" in filters:
            sub_brand_ids = filters["sub_brand_id"]
            if isinstance(sub_brand_ids, list) and len(sub_brand_ids) > 0:
                where_clauses.append("s.sub_brand_id = ANY(%(sub_brand_ids)s)")
                params["sub_brand_ids"] = sub_brand_ids
            elif not isinstance(sub_brand_ids, list):
                where_clauses.append("s.sub_brand_id = %(sub_brand_id)s")
                params["sub_brand_id"] = sub_brand_ids
        
        return " WHERE " + " AND ".join(where_clauses)
    
    def _build_order_by_clause(self, query: QueryRequest) -> str:
        """Constrói a cláusula ORDER BY de forma simplificada."""
        if not query.order_by:
            return ""
        
        order_key = list(query.order_by.keys())[0]
        direction = query.order_by[order_key].upper()
        if direction not in ['ASC', 'DESC']:
            direction = 'ASC'
        
        if order_key in query.metrics:
            if query.dimensions:
                order_expression = order_key
            else:
                order_expression = self.ORDER_BY_METRIC_MAP.get(order_key, order_key)
        elif order_key in query.dimensions:
            order_expression = self.ORDER_BY_DIMENSION_MAP.get(order_key)
            if not order_expression:
                order_expression = self.ORDER_BY_DIMENSION_MAP.get(query.dimensions[0], query.dimensions[0])
        else:
            if query.metrics:
                order_expression = self.ORDER_BY_METRIC_MAP.get(query.metrics[0], query.metrics[0])
            elif query.dimensions:
                order_expression = self.ORDER_BY_DIMENSION_MAP.get(query.dimensions[0], query.dimensions[0])
            else:
                return ""
        
        return f" ORDER BY {order_expression} {direction}"

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        """
        Constrói a query SQL dinamicamente baseado em dimensões, métricas e filtros.
        Utiliza mapeamentos constantes para evitar repetição de código (DRY).
        """
        params = {}
        filters = query.filters or {}
        
        select_clauses = self._build_select_clauses(query)
        sql = f"SELECT {', '.join(select_clauses)} FROM {self.materialized_view_name} mv"
        sql += self._build_joins(query, filters)
        sql += self._build_where_clauses(filters, params)
        
        if query.dimensions:
            group_by_clauses = [
                self.GROUP_BY_MAP[dim] 
                for dim in query.dimensions 
                if dim in self.GROUP_BY_MAP
            ]
            if group_by_clauses:
                sql += f" GROUP BY {', '.join(group_by_clauses)}"
        
        sql += self._build_order_by_clause(query)
        sql += " LIMIT %(limit)s"
        params["limit"] = query.limit or 100

        logger.info(f"SQL Gerado (KPI): {sql}")
        return sql, params

    async def execute(self, query: QueryRequest) -> list:
        logger.info("Executando KpiSummaryStrategy...")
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