# Comandos Docker Compose - Gerar Dados e Rodar Aplicação

Este documento contém os comandos essenciais para gerar dados e rodar a aplicação completa.

## 🚀 Comandos Essenciais

### 1. Subir todos os serviços

```bash
cd /home/fabiano/Projetos/nola-god-level
docker compose up -d
```

### 2. Verificar status dos serviços

```bash
docker compose ps
```

### 3. Gerar dados do banco

```bash
docker compose exec backend python /app/scripts/generate_data.py \
  --db-url "postgresql://challenge:challenge_2024@postgres:5432/challenge_db" \
  --months 24 \
  --stores 50 \
  --products 500 \
  --items 200 \
  --customers 10000
```

**Parâmetros:**
- `--months 24`: Gera 24 meses de dados (2 anos)
- `--stores 50`: Cria 50 lojas
- `--products 500`: Cria 500 produtos
- `--items 200`: Cria 200 itens (customizações)
- `--customers 10000`: Cria 10.000 clientes

### 4. Limpar dados antigos e gerar novos (COMEÇAR DO ZERO)

```bash
# Limpar vendas e dados relacionados
docker compose exec postgres psql -U challenge -d challenge_db -c "
  TRUNCATE TABLE sales CASCADE;
  TRUNCATE TABLE product_sales CASCADE;
  TRUNCATE TABLE customers CASCADE;
"

# Gerar novos dados
docker compose exec backend python /app/scripts/generate_data.py \
  --db-url "postgresql://challenge:challenge_2024@postgres:5432/challenge_db" \
  --months 24 \
  --stores 50 \
  --products 500 \
  --items 200 \
  --customers 10000
```

### 5. Atualizar Materialized Views (para dados aparecerem no dashboard)

```bash
docker compose exec postgres psql -U challenge -d challenge_db -c "
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_kpi_summary_hourly;
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_product_performance_hourly;
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_customer_summary;
"
```

### 6. Limpar cache do Redis

```bash
docker compose exec cache redis-cli FLUSHALL
```

### 7. Reiniciar backend

```bash
docker compose restart backend
```

### 8. Rodar frontend (localmente)

```bash
cd frontend
npm run dev
```

O frontend estará disponível em: `http://localhost:5173`

## 🔄 Fluxo Completo: Gerar Dados e Ver no Dashboard

```bash
# 1. Subir serviços
cd /home/fabiano/Projetos/nola-god-level
docker compose up -d

# 2. Aguardar banco ficar pronto (30 segundos)
sleep 30

# 3. Limpar dados antigos (opcional, se quiser começar do zero)
docker compose exec postgres psql -U challenge -d challenge_db -c "
  TRUNCATE TABLE sales CASCADE;
  TRUNCATE TABLE product_sales CASCADE;
  TRUNCATE TABLE customers CASCADE;
"

# 4. Gerar dados
docker compose exec backend python /app/scripts/generate_data.py \
  --db-url "postgresql://challenge:challenge_2024@postgres:5432/challenge_db" \
  --months 24 \
  --stores 50 \
  --products 500 \
  --items 200 \
  --customers 10000

# 5. Atualizar views materializadas
docker compose exec postgres psql -U challenge -d challenge_db -c "
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_kpi_summary_hourly;
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_product_performance_hourly;
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_customer_summary;
"

# 6. Limpar cache
docker compose exec cache redis-cli FLUSHALL

# 7. Reiniciar backend
docker compose restart backend

# 8. Rodar frontend (em outro terminal)
cd frontend
npm run dev
```

## 📊 Verificar se os dados foram gerados

```bash
# Quantas vendas foram criadas
docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT COUNT(*) FROM sales;"

# Quantos canais existem
docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT COUNT(*) FROM channels;"

# Quantos produtos existem
docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT COUNT(*) FROM products;"

# Verificar duplicatas de canais (deve retornar 6 canais únicos)
docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT name, COUNT(*) FROM channels GROUP BY name;"
```

## 🐛 Troubleshooting

### Problema: "Nenhum dado encontrado" no dashboard

**Solução:**
1. Verifique se os dados foram gerados:
   ```bash
   docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT COUNT(*) FROM sales;"
   ```

2. Se não houver dados, gere novamente (veja comando acima)

3. Atualize as Materialized Views:
   ```bash
   docker compose exec postgres psql -U challenge -d challenge_db -c "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_kpi_summary_hourly;"
   ```

4. Limpe o cache:
   ```bash
   docker compose exec cache redis-cli FLUSHALL
   ```

5. Reinicie o backend:
   ```bash
   docker compose restart backend
   ```

### Problema: Canais duplicados

**Solução:**
Já foi corrigido! O backend agora usa `DISTINCT ON` para retornar apenas canais únicos. Se ainda aparecer duplicatas:
1. Limpe o cache do navegador (Ctrl+Shift+Delete)
2. Reinicie o frontend
3. Recarregue a página (F5)

### Problema: Backend não responde

```bash
# Ver logs
docker compose logs backend --tail 100

# Reiniciar
docker compose restart backend

# Se ainda não funcionar, rebuild
docker compose down
docker compose up -d --build
```

## 📝 Notas Importantes

1. **Tempo de geração**: Gerar 24 meses de dados leva aproximadamente 5-10 minutos
2. **Scheduler**: Atualiza as views automaticamente a cada 5 minutos
3. **Cache**: O Redis cache os resultados. Após gerar novos dados, limpe o cache
4. **Frontend**: Roda localmente com `npm run dev`, não está no docker-compose

---

**Pronto!** Use esses comandos sempre que precisar gerar dados ou reiniciar a aplicação.

