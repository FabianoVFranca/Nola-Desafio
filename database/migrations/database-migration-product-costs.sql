-- Migração: Adiciona campos de custo para produtos e itens
-- Permite calcular CMV (Custo de Mercadoria Vendida) e Margem de Lucro

-- 1. Adiciona campo de custo na tabela products
ALTER TABLE products
ADD COLUMN IF NOT EXISTS cost DECIMAL(10,2) DEFAULT 0.00;

COMMENT ON COLUMN products.cost IS 'Custo de compra/produção do produto (para cálculo de CMV e margem)';

-- 2. Adiciona campo de custo na tabela items
ALTER TABLE items
ADD COLUMN IF NOT EXISTS cost DECIMAL(10,2) DEFAULT 0.00;

COMMENT ON COLUMN items.cost IS 'Custo de compra/produção do item (para cálculo de CMV e margem)';

-- 3. Opcional: Criar tabela de histórico de custos (se custos mudarem ao longo do tempo)
-- Por enquanto, vamos usar custo fixo em products/items, mas deixamos essa opção para expansão futura
CREATE TABLE IF NOT EXISTS product_costs_history (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,  -- NULL = custo global
    cost DECIMAL(10,2) NOT NULL,
    effective_from TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    effective_to TIMESTAMP,  -- NULL = custo atual
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_product_costs_history_product ON product_costs_history(product_id);
CREATE INDEX IF NOT EXISTS idx_product_costs_history_store ON product_costs_history(store_id);
CREATE INDEX IF NOT EXISTS idx_product_costs_history_dates ON product_costs_history(effective_from, effective_to);

COMMENT ON TABLE product_costs_history IS 'Histórico de custos de produtos (permite custos diferentes por loja e período)';

-- 4. View auxiliar para obter custo atual de um produto
CREATE OR REPLACE VIEW v_product_current_cost AS
SELECT 
    p.id AS product_id,
    p.name AS product_name,
    COALESCE(
        (SELECT cost 
         FROM product_costs_history 
         WHERE product_id = p.id 
           AND (effective_to IS NULL OR effective_to > CURRENT_TIMESTAMP)
         ORDER BY effective_from DESC 
         LIMIT 1),
        p.cost
    ) AS current_cost
FROM products p;

COMMENT ON VIEW v_product_current_cost IS 'View que retorna o custo atual de cada produto (considera histórico se existir)';

-- 5. Índice para melhorar performance em queries de custo
CREATE INDEX IF NOT EXISTS idx_products_cost ON products(cost) WHERE cost > 0;
CREATE INDEX IF NOT EXISTS idx_items_cost ON items(cost) WHERE cost > 0;

