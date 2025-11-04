import os
import psycopg2
import psycopg2.extras
from psycopg2.pool import ThreadedConnectionPool
from contextlib import contextmanager
from decimal import Decimal
from datetime import datetime
from typing import Optional
import logging

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://challenge:challenge_2024@localhost:5432/challenge_db")

_pool = None

def _ensure_pool():
    global _pool
    if _pool is None:
        minconn = int(os.getenv("PG_POOL_MIN", "1"))
        maxconn = int(os.getenv("PG_POOL_MAX", "10"))
        _pool = ThreadedConnectionPool(minconn=minconn, maxconn=maxconn, dsn=DATABASE_URL)

@contextmanager
def get_db_connection():
    conn = None
    try:
        _ensure_pool()
        conn = _pool.getconn() if _pool else psycopg2.connect(DATABASE_URL)
        with conn.cursor() as c:
            c.execute("SET statement_timeout = %s", (int(os.getenv("PG_STATEMENT_TIMEOUT_MS", "15000")),))
        logger.debug(f"Conexão com {DATABASE_URL} estabelecida.")
        yield conn
    except psycopg2.OperationalError as e:
        logger.error(f"Erro operacional ao conectar ao DB: {e}")
        raise
    except Exception as e:
        logger.error(f"Erro inesperado ao conectar ao DB: {e}")
        raise
    finally:
        if conn:
            try:
                if _pool:
                    _pool.putconn(conn)
                else:
                    conn.close()
            except Exception:
                pass
            logger.debug(f"Conexão com {DATABASE_URL} fechada.")

class PostgresRepository:
    def check_connection(self) -> bool:
        try:
            with get_db_connection() as conn:
                with conn.cursor() as cursor:
                    cursor.execute("SELECT 1")
                    result = cursor.fetchone()
                    logger.info("Verificação de conexão com Postgres bem-sucedida.")
                    return result is not None
        except Exception as e:
            logger.error(f"Falha na verificação de conexão com Postgres: {e}")
            return False
    
    def get_sales_count(self) -> int:
        try:
            with get_db_connection() as conn:
                with conn.cursor() as cursor:
                    cursor.execute("SELECT COUNT(id) FROM sales WHERE sale_status_desc = 'COMPLETED'")
                    result = cursor.fetchone()
                    
                    if result:
                        return result[0]
                    return 0
        except Exception as e:
            logger.error(f"Erro ao buscar a contagem de vendas: {e}")
            raise # Re-levantamos o erro para ser tratado pelo chamador



    def execute_query(self, sql_query: str, params: dict) -> list[dict]:
            """
            Executa uma query SQL dinâmica (apenas SELECT) de forma segura
            e retorna os resultados como uma lista de dicionários limpos (serializáveis).
            """
            results = []
            try:
                with get_db_connection() as conn:
                    with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                        cursor.execute(sql_query, params)

                        if cursor.rowcount > 0:
                            raw_results = cursor.fetchall()

                            # --- CORREÇÃO DO 'TypeError' (AGORA INCLUI DATETIME) ---
                            for row in raw_results:
                                clean_row = {}
                                for key, value in row.items():
                                    if isinstance(value, Decimal):
                                        clean_row[key] = float(value) # Converte Decimal para float
                                    
                                    # --- LINHA NOVA DE CORREÇÃO ---
                                    elif isinstance(value, datetime):
                                        clean_row[key] = value.isoformat() # Converte datetime para string ISO
                                    # -------------------------------
                                        
                                    else:
                                        clean_row[key] = value
                                results.append(clean_row)
                            # --- FIM DA CORREÇÃO ---

                return results
            except Exception as e:
                logger.error(f"Erro ao executar query dinâmica: {e}\nQuery: {sql_query}\nParams: {params}", exc_info=True)
                raise

    def save_chart(self, title: str, description: Optional[str], config: dict) -> dict:
        """
        Salva um novo gráfico na tabela saved_charts.
        Retorna o gráfico salvo com ID e timestamps.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    import json
                    cursor.execute(
                        """
                        INSERT INTO saved_charts (title, description, config)
                        VALUES (%(title)s, %(description)s, %(config)s::jsonb)
                        RETURNING id, title, description, config, created_at, updated_at
                        """,
                        {
                            "title": title,
                            "description": description,
                            "config": json.dumps(config),
                        }
                    )
                    result = cursor.fetchone()
                    conn.commit()
                    
                    if result:
                        chart = dict(result)
                        chart["config"] = json.loads(chart["config"]) if isinstance(chart["config"], str) else chart["config"]
                        # Converte datetime para string ISO se necessário
                        if isinstance(chart.get("created_at"), datetime):
                            chart["created_at"] = chart["created_at"].isoformat()
                        if isinstance(chart.get("updated_at"), datetime):
                            chart["updated_at"] = chart["updated_at"].isoformat()
                        return chart
                    raise Exception("Falha ao salvar gráfico")
        except Exception as e:
            logger.error(f"Erro ao salvar gráfico: {e}", exc_info=True)
            raise

    def get_chart_by_id(self, chart_id: int) -> Optional[dict]:
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    import json
                    cursor.execute(
                        "SELECT id, title, description, config, created_at, updated_at FROM saved_charts WHERE id = %(id)s",
                        {"id": chart_id}
                    )
                    result = cursor.fetchone()
                    
                    if result:
                        chart = dict(result)
                        chart["config"] = json.loads(chart["config"]) if isinstance(chart["config"], str) else chart["config"]
                        # Converte datetime para string ISO se necessário
                        if isinstance(chart.get("created_at"), datetime):
                            chart["created_at"] = chart["created_at"].isoformat()
                        if isinstance(chart.get("updated_at"), datetime):
                            chart["updated_at"] = chart["updated_at"].isoformat()
                        return chart
                    return None
        except Exception as e:
            logger.error(f"Erro ao buscar gráfico: {e}", exc_info=True)
            raise

    def get_all_charts(self) -> list[dict]:
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    import json
                    cursor.execute(
                        """
                        SELECT id, title, description, config, created_at, updated_at
                        FROM saved_charts
                        ORDER BY created_at DESC
                        """
                    )
                    results = cursor.fetchall()
                    
                    charts = []
                    for row in results:
                        chart = dict(row)
                        chart["config"] = json.loads(chart["config"]) if isinstance(chart["config"], str) else chart["config"]
                        if isinstance(chart.get("created_at"), datetime):
                            chart["created_at"] = chart["created_at"].isoformat()
                        if isinstance(chart.get("updated_at"), datetime):
                            chart["updated_at"] = chart["updated_at"].isoformat()
                        charts.append(chart)
                    
                    return charts
        except Exception as e:
            logger.error(f"Erro ao buscar gráficos: {e}", exc_info=True)
            raise

    def update_chart(self, chart_id: int, title: Optional[str] = None, description: Optional[str] = None, config: Optional[dict] = None) -> Optional[dict]:
        """
        Atualiza um gráfico existente.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    import json
                    
                    updates = []
                    params = {"id": chart_id}
                    
                    if title is not None:
                        updates.append("title = %(title)s")
                        params["title"] = title
                    
                    if description is not None:
                        updates.append("description = %(description)s")
                        params["description"] = description
                    
                    if config is not None:
                        updates.append("config = %(config)s::jsonb")
                        params["config"] = json.dumps(config)
                    
                    if not updates:
                        return self.get_chart_by_id(chart_id)
                    
                    updates.append("updated_at = CURRENT_TIMESTAMP")
                    
                    cursor.execute(
                        f"""
                        UPDATE saved_charts
                        SET {', '.join(updates)}
                        WHERE id = %(id)s
                        RETURNING id, title, description, config, created_at, updated_at
                        """,
                        params
                    )
                    result = cursor.fetchone()
                    conn.commit()
                    
                    if result:
                        chart = dict(result)
                        chart["config"] = json.loads(chart["config"]) if isinstance(chart["config"], str) else chart["config"]
                        # Converte datetime para string ISO se necessário
                        if isinstance(chart.get("created_at"), datetime):
                            chart["created_at"] = chart["created_at"].isoformat()
                        if isinstance(chart.get("updated_at"), datetime):
                            chart["updated_at"] = chart["updated_at"].isoformat()
                        return chart
                    return None
        except Exception as e:
            logger.error(f"Erro ao atualizar gráfico: {e}", exc_info=True)
            raise

    def delete_chart(self, chart_id: int) -> bool:
        """
        Deleta um gráfico por ID.
        Retorna True se deletado com sucesso, False se não encontrado.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor() as cursor:
                    cursor.execute("DELETE FROM saved_charts WHERE id = %(id)s", {"id": chart_id})
                    conn.commit()
                    return cursor.rowcount > 0
        except Exception as e:
            logger.error(f"Erro ao deletar gráfico: {e}", exc_info=True)
            raise

    # ========== MÉTODOS DE ESTOQUE (PRODUCT_STOCK) ==========
    
    def get_stock_by_store_and_product(self, store_id: int, product_id: int) -> Optional[dict]:
        """
        Busca o estoque de um produto específico em uma loja específica.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    cursor.execute(
                        """
                        SELECT id, product_id, store_id, quantity, min_stock, last_updated, updated_by
                        FROM product_stock
                        WHERE store_id = %(store_id)s AND product_id = %(product_id)s
                        """,
                        {"store_id": store_id, "product_id": product_id}
                    )
                    result = cursor.fetchone()
                    
                    if result:
                        return dict(result)
                    return None
        except Exception as e:
            logger.error(f"Erro ao buscar estoque: {e}", exc_info=True)
            raise

    def get_all_stock_by_store(self, store_id: int) -> list[dict]:
        """
        Busca todo o estoque de uma loja específica.
        Retorna lista de produtos com seus estoques.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    cursor.execute(
                        """
                        SELECT 
                            ps.id,
                            ps.product_id,
                            ps.store_id,
                            ps.quantity,
                            ps.min_stock,
                            ps.last_updated,
                            ps.updated_by,
                            p.name AS product_name,
                            CASE 
                                WHEN ps.quantity <= ps.min_stock THEN true
                                ELSE false
                            END AS is_low_stock
                        FROM product_stock ps
                        JOIN products p ON ps.product_id = p.id
                        WHERE ps.store_id = %(store_id)s
                        ORDER BY p.name
                        """,
                        {"store_id": store_id}
                    )
                    results = cursor.fetchall()
                    stock_list = []
                    for row in results:
                        stock_list.append(dict(row))
                    return stock_list
        except Exception as e:
            logger.error(f"Erro ao buscar estoque da loja: {e}", exc_info=True)
            raise

    def get_all_stock_by_product(self, product_id: int) -> list[dict]:
        """
        Busca o estoque de um produto em todas as lojas.
        Útil para ver distribuição de estoque de um produto.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    cursor.execute(
                        """
                        SELECT 
                            ps.id,
                            ps.product_id,
                            ps.store_id,
                            ps.quantity,
                            ps.min_stock,
                            ps.last_updated,
                            ps.updated_by,
                            s.name AS store_name,
                            CASE 
                                WHEN ps.quantity <= ps.min_stock THEN true
                                ELSE false
                            END AS is_low_stock
                        FROM product_stock ps
                        JOIN stores s ON ps.store_id = s.id
                        WHERE ps.product_id = %(product_id)s
                        ORDER BY s.name
                        """,
                        {"product_id": product_id}
                    )
                    results = cursor.fetchall()
                    stock_list = []
                    for row in results:
                        stock_list.append(dict(row))
                    return stock_list
        except Exception as e:
            logger.error(f"Erro ao buscar estoque do produto: {e}", exc_info=True)
            raise

    def upsert_stock(self, product_id: int, store_id: int, quantity: float, min_stock: Optional[float] = None, updated_by: Optional[str] = None) -> dict:
        """
        Insere ou atualiza o estoque de um produto em uma loja.
        Se já existe, atualiza. Se não existe, cria.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    cursor.execute(
                        """
                        INSERT INTO product_stock (product_id, store_id, quantity, min_stock, updated_by)
                        VALUES (%(product_id)s, %(store_id)s, %(quantity)s, %(min_stock)s, %(updated_by)s)
                        ON CONFLICT (product_id, store_id)
                        DO UPDATE SET 
                            quantity = EXCLUDED.quantity,
                            min_stock = COALESCE(EXCLUDED.min_stock, product_stock.min_stock),
                            updated_by = EXCLUDED.updated_by,
                            last_updated = CURRENT_TIMESTAMP
                        RETURNING id, product_id, store_id, quantity, min_stock, last_updated, updated_by
                        """,
                        {
                            "product_id": product_id,
                            "store_id": store_id,
                            "quantity": quantity,
                            "min_stock": min_stock,
                            "updated_by": updated_by,
                        }
                    )
                    result = cursor.fetchone()
                    conn.commit()
                    
                    if result:
                        return dict(result)
                    raise Exception("Falha ao inserir/atualizar estoque")
        except Exception as e:
            logger.error(f"Erro ao inserir/atualizar estoque: {e}", exc_info=True)
            raise

    def update_stock_quantity(self, product_id: int, store_id: int, quantity_change: float, updated_by: Optional[str] = None) -> Optional[dict]:
        """
        Atualiza a quantidade de estoque (incrementa ou decrementa).
        Útil para quando uma venda é realizada ou produto é adicionado ao estoque.
        
        Exemplo:
        - quantity_change = -2.5 (vendeu 2.5 unidades)
        - quantity_change = +10 (adicionou 10 unidades ao estoque)
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    cursor.execute(
                        """
                        UPDATE product_stock
                        SET 
                            quantity = quantity + %(quantity_change)s,
                            updated_by = %(updated_by)s,
                            last_updated = CURRENT_TIMESTAMP
                        WHERE product_id = %(product_id)s AND store_id = %(store_id)s
                        RETURNING id, product_id, store_id, quantity, min_stock, last_updated, updated_by
                        """,
                        {
                            "product_id": product_id,
                            "store_id": store_id,
                            "quantity_change": quantity_change,
                            "updated_by": updated_by,
                        }
                    )
                    result = cursor.fetchone()
                    conn.commit()
                    
                    if result:
                        return dict(result)
                    return None  # Não encontrado
        except Exception as e:
            logger.error(f"Erro ao atualizar quantidade de estoque: {e}", exc_info=True)
            raise

    def get_low_stock_products(self, store_id: Optional[int] = None) -> list[dict]:
        """
        Busca produtos com estoque baixo (quantity <= min_stock).
        Se store_id for None, busca em todas as lojas.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    if store_id:
                        cursor.execute(
                            """
                            SELECT 
                                ps.id,
                                ps.product_id,
                                ps.store_id,
                                ps.quantity,
                                ps.min_stock,
                                ps.last_updated,
                                p.name AS product_name,
                                s.name AS store_name,
                                (ps.min_stock - ps.quantity) AS deficit
                            FROM product_stock ps
                            JOIN products p ON ps.product_id = p.id
                            JOIN stores s ON ps.store_id = s.id
                            WHERE ps.store_id = %(store_id)s AND ps.quantity <= ps.min_stock
                            ORDER BY deficit DESC
                            """,
                            {"store_id": store_id}
                        )
                    else:
                        cursor.execute(
                            """
                            SELECT 
                                ps.id,
                                ps.product_id,
                                ps.store_id,
                                ps.quantity,
                                ps.min_stock,
                                ps.last_updated,
                                p.name AS product_name,
                                s.name AS store_name,
                                (ps.min_stock - ps.quantity) AS deficit
                            FROM product_stock ps
                            JOIN products p ON ps.product_id = p.id
                            JOIN stores s ON ps.store_id = s.id
                            WHERE ps.quantity <= ps.min_stock
                            ORDER BY s.name, deficit DESC
                            """,
                            {}
                        )
                    
                    results = cursor.fetchall()
                    stock_list = []
                    for row in results:
                        stock_list.append(dict(row))
                    return stock_list
        except Exception as e:
            logger.error(f"Erro ao buscar produtos com estoque baixo: {e}", exc_info=True)
            raise

    def get_stock_consumption_by_product(self, product_id: int, start_date: Optional[datetime] = None, end_date: Optional[datetime] = None) -> dict:
        """
        Calcula o consumo de um produto (quantidade vendida) em todas as lojas.
        Útil para comparar estoque atual vs consumo.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    date_filter = ""
                    params = {"product_id": product_id}
                    
                    if start_date and end_date:
                        date_filter = "AND s.created_at BETWEEN %(start_date)s AND %(end_date)s"
                        params["start_date"] = start_date
                        params["end_date"] = end_date
                    
                    cursor.execute(
                        f"""
                        SELECT 
                            s.store_id,
                            st.name AS store_name,
                            SUM(ps.quantity) AS total_consumed
                        FROM product_sales ps
                        JOIN sales s ON ps.sale_id = s.id
                        JOIN stores st ON s.store_id = st.id
                        WHERE ps.product_id = %(product_id)s 
                            AND s.sale_status_desc = 'COMPLETED'
                            {date_filter}
                        GROUP BY s.store_id, st.name
                        ORDER BY total_consumed DESC
                        """,
                        params
                    )
                    results = cursor.fetchall()
                    consumption_list = []
                    for row in results:
                        consumption_list.append(dict(row))
                    return {
                        "product_id": product_id,
                        "consumption_by_store": consumption_list
                    }
        except Exception as e:
            logger.error(f"Erro ao calcular consumo do produto: {e}", exc_info=True)
            raise

    # ========== MÉTODOS DE CUSTO E LUCRO ==========
    
    def calculate_sale_cmv(self, sale_id: int) -> Optional[dict]:
        """
        Calcula o CMV (Custo de Mercadoria Vendida) de uma venda específica.
        
        CMV = Soma dos custos de todos os produtos e itens vendidos na venda.
        
        Returns:
            dict com sale_id, cmv_total, breakdown (produtos e itens)
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    # Busca produtos vendidos com seus custos
                    cursor.execute("""
                        SELECT 
                            ps.product_id,
                            p.name AS product_name,
                            ps.quantity,
                            COALESCE(p.cost, 0) AS product_cost,
                            (ps.quantity * COALESCE(p.cost, 0)) AS product_cmv
                        FROM product_sales ps
                        JOIN products p ON ps.product_id = p.id
                        WHERE ps.sale_id = %(sale_id)s
                    """, {"sale_id": sale_id})
                    products = cursor.fetchall()
                    
                    # Busca itens adicionados com seus custos
                    cursor.execute("""
                        SELECT 
                            ips.item_id,
                            i.name AS item_name,
                            ips.quantity,
                            COALESCE(i.cost, 0) AS item_cost,
                            (ips.quantity * COALESCE(i.cost, 0)) AS item_cmv
                        FROM item_product_sales ips
                        JOIN items i ON ips.item_id = i.id
                        JOIN product_sales ps ON ips.product_sale_id = ps.id
                        WHERE ps.sale_id = %(sale_id)s
                    """, {"sale_id": sale_id})
                    items = cursor.fetchall()
                    
                    # Busca itens aninhados com seus custos
                    cursor.execute("""
                        SELECT 
                            iips.item_id,
                            i.name AS item_name,
                            iips.quantity,
                            COALESCE(i.cost, 0) AS item_cost,
                            (iips.quantity * COALESCE(i.cost, 0)) AS item_cmv
                        FROM item_item_product_sales iips
                        JOIN items i ON iips.item_id = i.id
                        JOIN item_product_sales ips ON iips.item_product_sale_id = ips.id
                        JOIN product_sales ps ON ips.product_sale_id = ps.id
                        WHERE ps.sale_id = %(sale_id)s
                    """, {"sale_id": sale_id})
                    nested_items = cursor.fetchall()
                    
                    total_cmv = 0.0
                    
                    for product in products:
                        total_cmv += float(product['product_cmv'])
                    
                    for item in items:
                        total_cmv += float(item['item_cmv'])
                    
                    for nested in nested_items:
                        total_cmv += float(nested['item_cmv'])
                    
                    products_list = []
                    for product in products:
                        products_list.append(dict(product))
                    
                    items_list = []
                    for item in items:
                        items_list.append(dict(item))
                    
                    nested_items_list = []
                    for nested in nested_items:
                        nested_items_list.append(dict(nested))
                    
                    return {
                        "sale_id": sale_id,
                        "cmv_total": round(total_cmv, 2),
                        "breakdown": {
                            "products": products_list,
                            "items": items_list,
                            "nested_items": nested_items_list
                        }
                    }
        except Exception as e:
            logger.error(f"Erro ao calcular CMV da venda {sale_id}: {e}", exc_info=True)
            return None
    
    def calculate_profit_margin_by_sale(self, sale_id: int) -> Optional[dict]:
        """
        Calcula lucro e margem de uma venda específica.
        
        Lucro = Receita - CMV
        Margem = (Lucro / Receita) * 100
        
        Returns:
            dict com sale_id, revenue, cmv, profit, margin_percentage
        """
        try:
            # Busca receita da venda
            sale_info = self.execute_query(
                "SELECT total_amount, total_amount_items FROM sales WHERE id = %(sale_id)s",
                {"sale_id": sale_id}
            )
            
            if not sale_info:
                return None
            
            revenue = float(sale_info[0]['total_amount'])
            
            # Calcula CMV
            cmv_data = self.calculate_sale_cmv(sale_id)
            if not cmv_data:
                cmv = 0.0
            else:
                cmv = cmv_data['cmv_total']
            
            # Calcula lucro e margem
            profit = revenue - cmv
            margin_percentage = (profit / revenue * 100) if revenue > 0 else 0.0
            
            return {
                "sale_id": sale_id,
                "revenue": round(revenue, 2),
                "cmv": round(cmv, 2),
                "profit": round(profit, 2),
                "margin_percentage": round(margin_percentage, 2)
            }
        except Exception as e:
            logger.error(f"Erro ao calcular lucro/margem da venda {sale_id}: {e}", exc_info=True)
            return None
    
    def calculate_profit_margin_by_period(
        self, 
        start_date: datetime, 
        end_date: datetime,
        store_id: Optional[int] = None,
        channel_id: Optional[int] = None
    ) -> dict:
        """
        Calcula lucro e margem agregados em um período.
        
        Args:
            start_date: Data inicial
            end_date: Data final
            store_id: Filtrar por loja (opcional)
            channel_id: Filtrar por canal (opcional)
        
        Returns:
            dict com totais de receita, CMV, lucro e margem
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    # Filtros dinâmicos
                    where_clause = ["s.created_at BETWEEN %(start_date)s AND %(end_date)s", "s.sale_status_desc = 'COMPLETED'"]
                    params = {"start_date": start_date, "end_date": end_date}
                    
                    if store_id:
                        where_clause.append("s.store_id = %(store_id)s")
                        params["store_id"] = store_id
                    
                    if channel_id:
                        where_clause.append("s.channel_id = %(channel_id)s")
                        params["channel_id"] = channel_id
                    
                    where_sql = " AND ".join(where_clause)
                    
                    # Calcula receita total
                    cursor.execute(f"""
                        SELECT COALESCE(SUM(total_amount), 0) AS total_revenue
                        FROM sales s
                        WHERE {where_sql}
                    """, params)
                    revenue_result = cursor.fetchone()
                    total_revenue = float(revenue_result['total_revenue'])
                    
                    # Calcula CMV total
                    # Soma produtos vendidos
                    cursor.execute(f"""
                        SELECT COALESCE(SUM(ps.quantity * COALESCE(p.cost, 0)), 0) AS products_cmv
                        FROM product_sales ps
                        JOIN products p ON ps.product_id = p.id
                        JOIN sales s ON ps.sale_id = s.id
                        WHERE {where_sql}
                    """, params)
                    products_cmv = float(cursor.fetchone()['products_cmv'])
                    
                    # Soma itens vendidos
                    cursor.execute(f"""
                        SELECT COALESCE(SUM(ips.quantity * COALESCE(i.cost, 0)), 0) AS items_cmv
                        FROM item_product_sales ips
                        JOIN items i ON ips.item_id = i.id
                        JOIN product_sales ps ON ips.product_sale_id = ps.id
                        JOIN sales s ON ps.sale_id = s.id
                        WHERE {where_sql}
                    """, params)
                    items_cmv = float(cursor.fetchone()['items_cmv'])
                    
                    # Soma itens aninhados vendidos
                    cursor.execute(f"""
                        SELECT COALESCE(SUM(iips.quantity * COALESCE(i.cost, 0)), 0) AS nested_items_cmv
                        FROM item_item_product_sales iips
                        JOIN items i ON iips.item_id = i.id
                        JOIN item_product_sales ips ON iips.item_product_sale_id = ips.id
                        JOIN product_sales ps ON ips.product_sale_id = ps.id
                        JOIN sales s ON ps.sale_id = s.id
                        WHERE {where_sql}
                    """, params)
                    nested_items_cmv = float(cursor.fetchone()['nested_items_cmv'])
                    
                    total_cmv = products_cmv + items_cmv + nested_items_cmv
                    total_profit = total_revenue - total_cmv
                    margin_percentage = (total_profit / total_revenue * 100) if total_revenue > 0 else 0.0
                    
                    return {
                        "period": {
                            "start_date": start_date.isoformat(),
                            "end_date": end_date.isoformat()
                        },
                        "filters": {
                            "store_id": store_id,
                            "channel_id": channel_id
                        },
                        "totals": {
                            "revenue": round(total_revenue, 2),
                            "cmv": round(total_cmv, 2),
                            "profit": round(total_profit, 2),
                            "margin_percentage": round(margin_percentage, 2)
                        },
                        "breakdown": {
                            "products_cmv": round(products_cmv, 2),
                            "items_cmv": round(items_cmv, 2),
                            "nested_items_cmv": round(nested_items_cmv, 2)
                        }
                    }
        except Exception as e:
            logger.error(f"Erro ao calcular lucro/margem por período: {e}", exc_info=True)
            raise
    
    def get_products_with_cost(self, store_id: Optional[int] = None) -> list[dict]:
        """
        Lista produtos com seus custos e informações relevantes.
        """
        try:
            with get_db_connection() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cursor:
                    query = """
                        SELECT 
                            p.id,
                            p.name,
                            p.cost,
                            COUNT(DISTINCT ps.sale_id) AS total_sales_count,
                            COALESCE(SUM(ps.quantity), 0) AS total_quantity_sold,
                            COALESCE(SUM(ps.total_price), 0) AS total_revenue
                        FROM products p
                        LEFT JOIN product_sales ps ON p.id = ps.product_id
                        LEFT JOIN sales s ON ps.sale_id = s.id AND s.sale_status_desc = 'COMPLETED'
                    """
                    
                    if store_id:
                        query += """
                            WHERE (s.store_id = %(store_id)s OR s.store_id IS NULL)
                            GROUP BY p.id, p.name, p.cost
                            ORDER BY p.name
                        """
                        cursor.execute(query, {"store_id": store_id})
                    else:
                        query += """
                            GROUP BY p.id, p.name, p.cost
                            ORDER BY p.name
                        """
                        cursor.execute(query)
                    
                    results = cursor.fetchall()
                    products_list = []
                    for row in results:
                        products_list.append(dict(row))
                    return products_list
        except Exception as e:
            logger.error(f"Erro ao buscar produtos com custo: {e}", exc_info=True)
            raise

    def refresh_materialized_view(self, view_name: str) -> None:
        """
        Atualiza (refresh) uma Materialized View usando CONCURRENTLY.
        CONCURRENTLY permite que a MV continue sendo consultada durante a atualização.
        
        Args:
            view_name: Nome da Materialized View (ex: 'mv_kpi_summary_hourly')
        """
        try:
            with get_db_connection() as conn:
                # CONCURRENTLY requer que a MV tenha um UNIQUE INDEX
                sql = f"REFRESH MATERIALIZED VIEW CONCURRENTLY {view_name}"
                with conn.cursor() as cursor:
                    cursor.execute(sql)
                    conn.commit()
                    logger.info(f"Materialized View '{view_name}' atualizada com sucesso.")
        except Exception as e:
            logger.error(f"Erro ao atualizar Materialized View '{view_name}': {e}", exc_info=True)
            raise
    