-- Trigger para decrementar estoque automaticamente quando venda é completada
-- Considera produtos e itens (adicionais) vendidos

-- Função que processa o estoque quando uma venda muda para COMPLETED
CREATE OR REPLACE FUNCTION process_sale_stock_decrement()
RETURNS TRIGGER AS $$
DECLARE
    product_record RECORD;
    item_record RECORD;
    store_id_val INTEGER;
BEGIN
    -- Só processa se a venda mudou para COMPLETED
    IF NEW.sale_status_desc = 'COMPLETED' AND 
       (OLD.sale_status_desc IS NULL OR OLD.sale_status_desc != 'COMPLETED') THEN
        
        store_id_val := NEW.store_id;
        
        -- 1. Decrementa estoque dos PRODUTOS vendidos
        FOR product_record IN 
            SELECT product_id, quantity
            FROM product_sales
            WHERE sale_id = NEW.id
        LOOP
            -- Tenta atualizar estoque (se existir)
            UPDATE product_stock
            SET 
                quantity = quantity - product_record.quantity,
                last_updated = CURRENT_TIMESTAMP,
                updated_by = format('sale_%s_auto', NEW.id)
            WHERE product_id = product_record.product_id
              AND store_id = store_id_val
              AND EXISTS (
                  SELECT 1 FROM product_stock 
                  WHERE product_id = product_record.product_id 
                    AND store_id = store_id_val
              );
            
            -- Se não atualizou nenhuma linha, estoque não existe (produto pode não ter controle de estoque)
            -- Isso é OK, apenas não decrementa
        END LOOP;
        
        -- 2. Decrementa estoque dos ITENS adicionados aos produtos
        FOR item_record IN
            SELECT ips.item_id, ips.quantity
            FROM item_product_sales ips
            JOIN product_sales ps ON ips.product_sale_id = ps.id
            WHERE ps.sale_id = NEW.id
        LOOP
            -- Tenta atualizar estoque do item (se item tiver estoque)
            -- Assumindo que items também podem estar na tabela products ou ter mapeamento
            -- Por enquanto, tentamos atualizar usando item_id como product_id
            -- (Isso funciona se items também têm estoque na tabela product_stock)
            UPDATE product_stock
            SET 
                quantity = quantity - item_record.quantity,
                last_updated = CURRENT_TIMESTAMP,
                updated_by = format('sale_%s_item_auto', NEW.id)
            WHERE product_id = item_record.item_id
              AND store_id = store_id_val
              AND EXISTS (
                  SELECT 1 FROM product_stock 
                  WHERE product_id = item_record.item_id 
                    AND store_id = store_id_val
              );
        END LOOP;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger que executa a função quando sale_status_desc muda
CREATE TRIGGER trigger_sale_stock_decrement
    AFTER UPDATE OF sale_status_desc ON sales
    FOR EACH ROW
    WHEN (NEW.sale_status_desc = 'COMPLETED' AND 
          (OLD.sale_status_desc IS NULL OR OLD.sale_status_desc != 'COMPLETED'))
    EXECUTE FUNCTION process_sale_stock_decrement();

-- Comentários para documentação
COMMENT ON FUNCTION process_sale_stock_decrement() IS 
'Decrementa estoque automaticamente quando uma venda é completada. Considera produtos e itens vendidos.';

COMMENT ON TRIGGER trigger_sale_stock_decrement ON sales IS 
'Executa decremento de estoque quando sale_status_desc muda para COMPLETED.';

