# backend/core/cache/redis_repository.py

import os
import redis
import json
import logging

# Configuração de Log
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

# Pega a URL do Redis do ambiente (fornecida pelo docker-compose)
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

class RedisRepository:
    """
    Classe responsável pela interação com o Cache Redis.
    Implementa o Repository Pattern para gerenciar o caching de respostas JSON.
    """
    def __init__(self, redis_url: str = REDIS_URL):
        """Inicializa a conexão Redis usando a URL do ambiente."""
        try:
            # redis.from_url gerencia o parsing da URL (host, porta, etc.)
            self._redis_client = redis.from_url(redis_url, decode_responses=True)
            logger.info(f"Redis client initialized using {redis_url}")
        except Exception as e:
            logger.error(f"Failed to initialize Redis client: {e}")
            self._redis_client = None

    def check_connection(self) -> bool:
        """Verifica se a conexão com o Redis está ativa (PING)."""
        if not self._redis_client:
            return False
        try:
            # O comando PING do Redis retorna True se a conexão estiver ativa
            return self._redis_client.ping()
        except redis.exceptions.ConnectionError as e:
            logger.error(f"Redis connection check failed: {e}")
            return False

    def get_report(self, key: str) -> dict | None:
        """Busca uma resposta JSON no cache usando a chave (ex: report:faturamento:7dias)."""
        if not self._redis_client:
            return None
        
        cached_data = self._redis_client.get(key)
        if cached_data:
            logger.info(f"Cache HIT for key: {key}")
            # O valor é armazenado como string JSON; decodificamos para um dicionário Python
            return json.loads(cached_data)
        
        logger.info(f"Cache MISS for key: {key}")
        return None

    def set_report(self, key: str, data: dict, ttl_seconds: int = 900) -> None:
        """
        Salva uma resposta JSON no cache com um tempo de vida (TTL).
        ttl_seconds = 900s (15 minutos) é o nosso valor padrão de TTL, alinhado à estratégia de refresh.
        """
        if not self._redis_client:
            return
        
        # Codificamos o dicionário Python para uma string JSON
        json_data = json.dumps(data)
        self._redis_client.set(key, json_data, ex=ttl_seconds)
        logger.info(f"Cache SET successful for key: {key} with TTL: {ttl_seconds}s")

    def clear_all_cache(self) -> None:
        """
        Limpa todo o cache (usado pelo Scheduler após o refresh da MV).
        Esta é a nossa implementação de FLUSHALL.
        """
        if not self._redis_client:
            return
        
        self._redis_client.flushall()
        logger.info("Scheduler executed FLUSHALL on Redis cache.")

    def delete_by_prefix(self, prefix: str) -> int:
        """
        Remove keys by prefix using SCAN to avoid blocking Redis.
        Returns number of deleted keys.
        """
        if not self._redis_client:
            return 0
        cursor = 0
        total_deleted = 0
        pattern = f"{prefix}*"
        while True:
            cursor, keys = self._redis_client.scan(cursor=cursor, match=pattern, count=500)
            if keys:
                total_deleted += self._redis_client.delete(*keys)
            if cursor == 0:
                break
        logger.info(f"Deleted {total_deleted} keys with prefix '{prefix}'.")
        return total_deleted