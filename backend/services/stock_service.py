import logging
from typing import Optional
from backend.core.database.postgres_repository import PostgresRepository

logger = logging.getLogger(__name__)


class StockService:
    
    def __init__(self, db_repo: PostgresRepository):
        self.db_repo = db_repo
    
    def process_sale_completion(self, sale_id: int) -> dict:
        try:
            sale_info = self._get_sale_info(sale_id)
            if not sale_info:
                raise ValueError(f"Venda {sale_id} não encontrada")
            
            if sale_info['sale_status_desc'] != 'COMPLETED':
                logger.warning(f"Venda {sale_id} não está COMPLETED. Status: {sale_info['sale_status_desc']}")
                return {"message": "Venda não está completada", "updated": False}
            
            store_id = sale_info['store_id']
            updated_items = []
            errors = []
            
            product_sales = self._get_product_sales(sale_id)
            for ps in product_sales:
                try:
                    result = self.db_repo.update_stock_quantity(
                        product_id=ps['product_id'],
                        store_id=store_id,
                        quantity_change=-ps['quantity'],
                        updated_by=f"sale_{sale_id}"
                    )
                    
                    if result:
                        updated_items.append({
                            "type": "product",
                            "product_id": ps['product_id'],
                            "quantity": -ps['quantity'],
                            "new_quantity": result['quantity']
                        })
                    else:
                        logger.debug(f"Estoque não encontrado para produto {ps['product_id']} na loja {store_id}")
                        
                except Exception as e:
                    error_msg = f"Erro ao atualizar estoque do produto {ps['product_id']}: {e}"
                    logger.error(error_msg, exc_info=True)
                    errors.append(error_msg)
            
            item_sales = self._get_item_product_sales(sale_id)
            for item_sale in item_sales:
                try:
                    item_id = item_sale['item_id']
                    
                    result = self.db_repo.update_stock_quantity(
                        product_id=item_id,
                        store_id=store_id,
                        quantity_change=-item_sale['quantity'],
                        updated_by=f"sale_{sale_id}_item"
                    )
                    
                    if result:
                        updated_items.append({
                            "type": "item",
                            "item_id": item_id,
                            "quantity": -item_sale['quantity'],
                            "new_quantity": result['quantity']
                        })
                    else:
                        logger.debug(f"Estoque não encontrado para item {item_id} na loja {store_id}")
                        
                except Exception as e:
                    error_msg = f"Erro ao atualizar estoque do item {item_id}: {e}"
                    logger.error(error_msg, exc_info=True)
                    errors.append(error_msg)
            
            nested_items = self._get_nested_item_sales(sale_id)
            for nested_item in nested_items:
                try:
                    result = self.db_repo.update_stock_quantity(
                        product_id=nested_item['item_id'],
                        store_id=store_id,
                        quantity_change=-nested_item['quantity'],
                        updated_by=f"sale_{sale_id}_nested_item"
                    )
                    
                    if result:
                        updated_items.append({
                            "type": "nested_item",
                            "item_id": nested_item['item_id'],
                            "quantity": -nested_item['quantity'],
                            "new_quantity": result['quantity']
                        })
                    else:
                        logger.debug(f"Estoque não encontrado para item aninhado {nested_item['item_id']}")
                except Exception as e:
                    logger.debug(f"Item aninhado {nested_item['item_id']} não tem estoque: {e}")
            
            return {
                "sale_id": sale_id,
                "store_id": store_id,
                "updated": True,
                "items_updated": len(updated_items),
                "updated_items": updated_items,
                "errors": errors if errors else None
            }
            
        except Exception as e:
            logger.error(f"Erro ao processar conclusão de venda {sale_id}: {e}", exc_info=True)
            raise
    
    def _get_sale_info(self, sale_id: int) -> Optional[dict]:
        try:
            query = "SELECT id, store_id, sale_status_desc FROM sales WHERE id = %(sale_id)s"
            result = self.db_repo.execute_query(query, {"sale_id": sale_id})
            return result[0] if result else None
        except Exception as e:
            logger.error(f"Erro ao buscar venda {sale_id}: {e}", exc_info=True)
            return None
    
    def _get_product_sales(self, sale_id: int) -> list[dict]:
        try:
            query = """
                SELECT product_id, quantity
                FROM product_sales
                WHERE sale_id = %(sale_id)s
            """
            return self.db_repo.execute_query(query, {"sale_id": sale_id})
        except Exception as e:
            logger.error(f"Erro ao buscar produtos da venda {sale_id}: {e}", exc_info=True)
            return []
    
    def _get_item_product_sales(self, sale_id: int) -> list[dict]:
        try:
            query = """
                SELECT ips.item_id, ips.quantity
                FROM item_product_sales ips
                JOIN product_sales ps ON ips.product_sale_id = ps.id
                WHERE ps.sale_id = %(sale_id)s
            """
            return self.db_repo.execute_query(query, {"sale_id": sale_id})
        except Exception as e:
            logger.error(f"Erro ao buscar itens da venda {sale_id}: {e}", exc_info=True)
            return []
    
    def _get_nested_item_sales(self, sale_id: int) -> list[dict]:
        try:
            query = """
                SELECT iips.item_id, iips.quantity
                FROM item_item_product_sales iips
                JOIN item_product_sales ips ON iips.item_product_sale_id = ips.id
                JOIN product_sales ps ON ips.product_sale_id = ps.id
                WHERE ps.sale_id = %(sale_id)s
            """
            return self.db_repo.execute_query(query, {"sale_id": sale_id})
        except Exception as e:
            logger.debug(f"Erro ao buscar itens aninhados da venda {sale_id}: {e}")
            return []
    
    def revert_sale_stock(self, sale_id: int) -> dict:
        try:
            sale_info = self._get_sale_info(sale_id)
            if not sale_info:
                raise ValueError(f"Venda {sale_id} não encontrada")
            
            store_id = sale_info['store_id']
            updated_items = []
            
            product_sales = self._get_product_sales(sale_id)
            for ps in product_sales:
                try:
                    result = self.db_repo.update_stock_quantity(
                        product_id=ps['product_id'],
                        store_id=store_id,
                        quantity_change=ps['quantity'],
                        updated_by=f"sale_{sale_id}_reverted"
                    )
                    
                    if result:
                        updated_items.append({
                            "type": "product",
                            "product_id": ps['product_id'],
                            "quantity": ps['quantity'],
                            "new_quantity": result['quantity']
                        })
                except Exception as e:
                    logger.error(f"Erro ao reverter estoque do produto {ps['product_id']}: {e}")
            
            item_sales = self._get_item_product_sales(sale_id)
            for item_sale in item_sales:
                try:
                    result = self.db_repo.update_stock_quantity(
                        product_id=item_sale['item_id'],
                        store_id=store_id,
                        quantity_change=item_sale['quantity'],
                        updated_by=f"sale_{sale_id}_item_reverted"
                    )
                    
                    if result:
                        updated_items.append({
                            "type": "item",
                            "item_id": item_sale['item_id'],
                            "quantity": item_sale['quantity'],
                            "new_quantity": result['quantity']
                        })
                except Exception as e:
                    logger.debug(f"Item {item_sale['item_id']} não tem estoque para reverter: {e}")
            
            nested_items = self._get_nested_item_sales(sale_id)
            for nested_item in nested_items:
                try:
                    result = self.db_repo.update_stock_quantity(
                        product_id=nested_item['item_id'],
                        store_id=store_id,
                        quantity_change=nested_item['quantity'],
                        updated_by=f"sale_{sale_id}_nested_item_reverted"
                    )
                    
                    if result:
                        updated_items.append({
                            "type": "nested_item",
                            "item_id": nested_item['item_id'],
                            "quantity": nested_item['quantity'],
                            "new_quantity": result['quantity']
                        })
                except Exception as e:
                    logger.debug(f"Item aninhado {nested_item['item_id']} não tem estoque para reverter: {e}")
            
            return {
                "sale_id": sale_id,
                "store_id": store_id,
                "reverted": True,
                "items_reverted": len(updated_items),
                "updated_items": updated_items
            }
            
        except Exception as e:
            logger.error(f"Erro ao reverter estoque da venda {sale_id}: {e}", exc_info=True)
            raise

