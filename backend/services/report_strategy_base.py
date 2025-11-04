from abc import ABC, abstractmethod
from typing import Optional
from backend.models.query_request import QueryRequest
from backend.core.database.postgres_repository import PostgresRepository

class ReportStrategy(ABC):
    """
    Interface base para todas as estratégias de relatório.
    Define o contrato comum e permite que cada estratégia defina seu próprio TTL.
    """
    
    @property
    @abstractmethod
    def cache_ttl_seconds(self) -> int:
        """
        Retorna o TTL (Time To Live) em segundos para cache desta estratégia.
        Cada estratégia pode definir seu próprio tempo de cache baseado na frequência
        de atualização dos dados e custo computacional.
        """
        return 900
    
    @abstractmethod
    async def execute(self, query: QueryRequest) -> list:
        """
        Executa a lógica de negócio da estratégia e retorna os dados do relatório.
        Cada estratégia implementa sua própria lógica de consulta e processamento.
        """
        pass