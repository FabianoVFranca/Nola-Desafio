-- Migração: Tabela para gráficos salvos
-- Execute este script após criar o schema inicial

CREATE TABLE IF NOT EXISTS saved_charts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    config JSONB NOT NULL,  -- Armazena a configuração completa do gráfico
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para busca e ordenação
CREATE INDEX IF NOT EXISTS idx_saved_charts_title ON saved_charts USING gin(to_tsvector('portuguese', title));
CREATE INDEX IF NOT EXISTS idx_saved_charts_created_at ON saved_charts(created_at DESC);

