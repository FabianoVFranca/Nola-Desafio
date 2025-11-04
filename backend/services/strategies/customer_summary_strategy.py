# backend/services/strategies/customer_summary_strategy.py

import logging
from fastapi.concurrency import run_in_threadpool
from datetime import datetime, timedelta

# Importa a Interface e os Repositórios
from backend.services.report_strategy_base import ReportStrategy
from ...models.query_request import QueryRequest
from ...core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)

class CustomerSummaryStrategy(ReportStrategy):
    """
    Estratégia para análise de clientes em risco.
    Usa a Vista Materializada 'mv_customer_summary'.
    """
    
    @property
    def cache_ttl_seconds(self) -> int:
        """Customer Summary: cache de 30 minutos (1800s)."""
        return 1800

    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo
        self.materialized_view_name = "mv_customer_summary"

    def _build_sql_query(self, query: QueryRequest) -> tuple[str, dict]:
        """Constrói a query SQL para encontrar clientes em risco."""

        # Pega os filtros do pedido, com valores padrão seguros
        filters = query.filters or {}
        min_compras = int(filters.get("min_purchases", 3)) # Padrão: 3 compras
        dias_sem_voltar = int(filters.get("days_inactive", 30)) # Padrão: 30 dias

        # Calcula a data limite
        data_limite = datetime.now() - timedelta(days=dias_sem_voltar)

        sql = f"""
        SELECT
            c.customer_name,
            c.email,
            c.phone_number,
            mv.total_de_vendas,
            mv.ltv_faturamento_total,
            mv.ultima_compra
        FROM
            {self.materialized_view_name} mv
        JOIN
            customers c ON mv.customer_id = c.id
        WHERE
            mv.total_de_vendas >= %(min_compras)s
            AND mv.ultima_compra <= %(data_limite)s
        """

        params = {
            "min_compras": min_compras,
            "data_limite": data_limite
        }

        # Adiciona ordenação e limite do pedido
        sql += " ORDER BY mv.ultima_compra ASC, mv.total_de_vendas DESC" # Mostra os mais "frios" primeiro
        sql += " LIMIT %(limit)s"
        params["limit"] = query.limit or 100 # Limita a lista de clientes

        logger.info(f"SQL Gerado: {sql}")
        return sql, params

    async def execute(self, query: QueryRequest) -> list:
        """Executa a query de clientes no banco de dados."""
        logger.info("Executando CustomerSummaryStrategy...")

        sql_query, params = self._build_sql_query(query)

        # Usa o threadpool para a chamada síncrona
        result = await run_in_threadpool(
            self.db_repo.execute_query, 
            sql_query=sql_query, 
            params=params
        )

        return result