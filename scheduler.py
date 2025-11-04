# scheduler.py

import logging
import time
import os
import psycopg2 # Importa para capturar erros específicos do Postgres
from apscheduler.schedulers.blocking import BlockingScheduler

# Importamos os Repositórios que criámos e testámos
from backend.core.database.postgres_repository import PostgresRepository
from backend.core.cache.redis_repository import RedisRepository

# Configuração de Log
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Horários de atualização definidos (Ciclo Operacional)
# Aceita formatos: "5,16" ou "5,16:00" (vamos normalizar para apenas horas inteiras)
REFRESH_HOURS_RAW = os.getenv("REFRESH_HOURS", '5,16')

def _parse_refresh_hours(raw: str) -> list[int]:
    hours: list[int] = []
    for part in (raw or '').split(','):
        part = part.strip()
        if not part:
            continue
        # Suporta formato HH:MM -> pega apenas HH
        if ':' in part:
            part = part.split(':', 1)[0]
        try:
            hour = int(part)
            if 0 <= hour <= 23:
                hours.append(hour)
        except ValueError:
            continue
    # fallback seguro
    return hours or [5, 16]

REFRESH_HOURS = _parse_refresh_hours(REFRESH_HOURS_RAW)

# Lista de Vistas Materializadas que definimos no ADR-01
VIEWS_TO_REFRESH = [
    'mv_kpi_summary_hourly',
    'mv_product_performance_hourly',
    'mv_customer_summary',
]

def refresh_data_pipeline(db_repo: PostgresRepository, cache_repo: RedisRepository):
    """
    Executa a sequência de atualização agendada:
    1. Atualiza as Vistas Materializadas no PostgreSQL (o trabalho pesado).
    2. Limpa todo o cache no Redis.
    """
    start_time = time.time()
    logger.info("--- INICIANDO CICLO DE REFRESH AGENDADO ---")
    success = True # Flag para controlar se a limpeza do cache deve ocorrer

    # --- 1. CONECTAR E ATUALIZAR AS MVs (POSTGRES) ---
    logger.info("Passo 1: Atualizando Vistas Materializadas no Postgres...")
    try:
        if not db_repo.check_connection():
             logger.error("Falha ao conectar ao Postgres. Abortando refresh.")
             success = False
        else:
            for view_name in VIEWS_TO_REFRESH:
                logger.info(f"Tentando atualizar MV: {view_name}...")
                try:
                    # Usamos o método que adicionámos ao PostgresRepository
                    db_repo.refresh_materialized_view(view_name)
                    logger.info(f"✓ MV atualizada com sucesso: {view_name}")
                except Exception as e:
                    # Loga o erro específico daquela MV, mas continua para as outras
                    logger.error(f"Erro ao atualizar MV {view_name}: {e}")
                    success = False # Marca que algo falhou, mas não aborta tudo
                    # Poderíamos adicionar lógica aqui para tentar novamente mais tarde se desejado

    except psycopg2.Error as e: # Captura erros de conexão mais genéricos
        logger.error(f"Erro Crítico de Conexão com Postgres durante o refresh: {e}")
        success = False # Não podemos continuar se não conseguimos conectar
    except Exception as e: # Captura outros erros inesperados
        logger.error(f"Erro Inesperado durante o refresh do Postgres: {e}")
        success = False

    # --- 2. LIMPAR O CACHE (REDIS) ---
    # Só limpa o cache se TODOS os refreshes das MVs foram bem-sucedidos
    if success:
        logger.info("Passo 2: Invalidando Cache no Redis...")
        try:
            if cache_repo.check_connection():
                # Usa o método do RedisRepository
                cache_repo.clear_all_cache()
                logger.info("✓ Cache do Redis limpo (FLUSHALL) com sucesso.")
            else:
                logger.error("Falha ao conectar ao Redis. Cache não foi limpo.")
                # Considerar notificação / alerta aqui em produção
        except Exception as e:
            logger.error(f"Erro Inesperado ao limpar o Cache Redis: {e}")
    else:
        logger.warning("Refresh das MVs falhou ou incompleto. Cache NÃO foi limpo para evitar servir dados inconsistentes.")

    end_time = time.time()
    duration = end_time - start_time
    logger.info(f"--- CICLO DE REFRESH CONCLUÍDO em {duration:.2f} segundos ---")

# --- Bloco Principal de Execução ---
if __name__ == "__main__":
    logger.info("Iniciando o Serviço de Agendamento (Scheduler)...")

    # Inicializa os Repositórios uma vez
    # Eles usarão as variáveis de ambiente DATABASE_URL e REDIS_URL
    # passadas pelo docker-compose.yml
    db_repo = PostgresRepository()
    cache_repo = RedisRepository()

    # Cria o "relógio"
    scheduler = BlockingScheduler(timezone="America/Sao_Paulo") # Ou o fuso horário relevante

    # Adiciona o "trabalho" principal ao "relógio"
    scheduler.add_job(
        refresh_data_pipeline,
        'cron',
        hour=','.join(map(str, REFRESH_HOURS)),  # string "5,16" compatível com APScheduler
        minute=0,            # sempre no minuto zero
        # Passa as instâncias dos Repositórios para a função
        args=[db_repo, cache_repo],
        id='main_refresh_job', # ID para referência
        name='Daily MV Refresh and Cache Clear'
    )


    logger.info(f"Refresh agendado para rodar diariamente às horas: {','.join(map(str, REFRESH_HOURS))}:00")
    logger.info("Pressione Ctrl+C para desligar o scheduler.")

    try:
        # Liga o "relógio"
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        logger.info("Scheduler desligado pelo utilizador.")
        pass