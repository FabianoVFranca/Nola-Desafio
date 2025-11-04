-- Migração: Tabela de Estoque por Loja
-- Permite que cada loja tenha seu próprio estoque de produtos

CREATE TABLE IF NOT EXISTS product_stock (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    min_stock DECIMAL(10,2) DEFAULT 0,  -- Estoque mínimo para alertas
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),  -- Opcional: quem atualizou (sistema, usuário, etc)
    
    -- Garante que cada loja só tenha um registro por produto
    UNIQUE(product_id, store_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_product_stock_product ON product_stock(product_id);
CREATE INDEX IF NOT EXISTS idx_product_stock_store ON product_stock(store_id);
CREATE INDEX IF NOT EXISTS idx_product_stock_low_stock ON product_stock(store_id, product_id) 
    WHERE quantity <= min_stock;  -- Índice parcial para alertas de estoque baixo

-- Trigger para atualizar last_updated automaticamente
CREATE OR REPLACE FUNCTION update_product_stock_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_product_stock_timestamp
    BEFORE UPDATE ON product_stock
    FOR EACH ROW
    EXECUTE FUNCTION update_product_stock_timestamp();

-- Comentários para documentação
COMMENT ON TABLE product_stock IS 'Estoque de produtos por loja. Cada loja mantém seu próprio estoque.';
COMMENT ON COLUMN product_stock.quantity IS 'Quantidade atual em estoque';
COMMENT ON COLUMN product_stock.min_stock IS 'Estoque mínimo - usado para alertas quando quantity <= min_stock';
COMMENT ON COLUMN product_stock.last_updated IS 'Data/hora da última atualização do estoque';

-- IMPORTANTE: Execute também database-trigger-stock-automatic.sql para ativar decremento automático em vendas!

