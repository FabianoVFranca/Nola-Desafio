# Nola Analytics - Solução de Analytics para Restaurantes

Solução completa de analytics para restaurantes que permite explorar dados, criar visualizações customizadas e obter insights acionáveis sem depender de desenvolvedores.

---

### Pré-requisitos

- Docker e Docker Compose instalados
- Porta 8000 (backend) e 3000 (frontend) disponíveis
- Porta 5432 (PostgreSQL) disponível (opcional, se não usar Docker)

### Setup Rápido (5 minutos)

#### Opção 1: Local (Docker Compose)

```bash
# 1. Clone o repositório
git clone <repo-url>
cd nola-god-level

# 2. Inicie os serviços
docker compose up -d

# 3. Gere dados iniciais
docker compose --profile setup up data-generator

# 4. Acesse a aplicação
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000
# Documentação API: http://localhost:8000/docs
```

#### Opção 2: Cloud (Railway.app) ⭐

```bash
# 1. Instale Railway CLI
npm install -g @railway/cli

# 2. Login e deploy
railway login
./deploy-cloud.sh railway

# 3. Configure PostgreSQL e Redis no dashboard Railway
# 4. Configure variáveis de ambiente
```

**Pronto!** A aplicação está rodando.

**Para mais opções de deploy na cloud, veja:** [`DeployCloud.md`](./DeployCloud.md)

---

## Estrutura do Projeto

```
nola-god-level/
├── backend/              # API FastAPI
│   ├── api/routes/      # Rotas da API
│   ├── services/        # Lógica de negócio
│   │   └── strategies/  # Estratégias de análise
│   ├── core/            # Repositórios (DB, Cache)
│   └── models/          # Modelos Pydantic
│
├── frontend/            # Aplicação React
│   └── src/
│       ├── pages/       # Páginas principais
│       ├── components/  # Componentes reutilizáveis
│       ├── hooks/       # Custom hooks
│       └── utils/       # Utilitários
│
├── database/            # Scripts SQL
│   ├── schema/         # Schema principal
│   └── migrations/     # Migrações
│
├── scripts/             # Scripts auxiliares
│   └── generate_data.py # Gerador de dados
│
└── docker-compose.yml   # Orquestração de serviços
```

---

## 🔧 Comandos Úteis

### Docker Compose

```bash
# Iniciar todos os serviços
docker compose up -d

# Parar todos os serviços
docker compose down

# Ver logs
docker compose logs -f

# Ver logs de um serviço específico
docker compose logs -f backend
docker compose logs -f frontend

# Reiniciar um serviço
docker compose restart backend

# Rebuild (após mudanças no código)
docker compose up -d --build
```

### Geração de Dados

```bash
# Gerar dados (se necessário)
docker compose run --rm data-generator

# Ou manualmente:
python scripts/generate_data.py \
    --months 6 \
    --stores 50 \
    --products 500 \
    --items 200 \
    --customers 10000
```

### Banco de Dados

```bash
# Acessar PostgreSQL
docker compose exec postgres psql -U challenge -d challenge_db

# Backup do banco
docker compose exec postgres pg_dump -U challenge challenge_db > backup.sql

# Restaurar backup
docker compose exec -T postgres psql -U challenge challenge_db < backup.sql
```

---

## 📊 Análises Disponíveis

### 1. Análise de Customizações

- Top itens mais vendidos
- Produtos mais customizados
- Análise de remoções
- Análise por produto específico

### 2. Análise Geoespacial de Delivery

- Performance por bairro
- Performance por cidade
- Taxa de entregas no prazo por loja
- Dados para mapa de calor

### 3. Market Basket Analysis

- Pares de produtos comprados juntos
- Top combinações de produtos
- Distribuição de tamanho de cesta

### 4. Jornada do Cliente

- Segmentação RFM automática
- Customer Lifetime Value (CLV)
- Análise de retenção por coorte
- Distribuição de frequência

### 5. Previsão de Demanda

- Tendência linear
- Média móvel
- Padrões sazonais
- Previsão por produto

---

## 🐛 Troubleshooting

### Problema: Frontend não carrega

```bash
# Verifique se o frontend está rodando
docker compose ps frontend

# Veja os logs
docker compose logs frontend

# Se necessário, reinicie
docker compose restart frontend
```

### Problema: Backend retorna erro 500

```bash
# Verifique os logs do backend
docker compose logs backend

# Verifique se o banco está acessível
docker compose exec backend python -c "from backend.core.database.postgres_repository import PostgresRepository; repo = PostgresRepository(); print(repo.check_connection())"
```

### Problema: Banco de dados vazio

```bash
# Gere os dados
docker compose run --rm data-generator

# Ou verifique se o data-generator já rodou
docker compose logs data-generator
```

### Problema: Cache não funciona

```bash
# Verifique se Redis está rodando
docker compose ps cache

# Limpe o cache se necessário
docker compose exec cache redis-cli FLUSHALL
```

---

## 📚 Documentação

### Documentação Completa

- `docs/ARQUITETURA.md` - Arquitetura geral
- `docs/BACKEND.md` - Decisões do backend
- `docs/FRONTEND.md` - Decisões do frontend
- `docs/DATABASE.md` - Estrutura do banco
- `docs/ANALISES_AVANCADAS.md` - Análises implementadas

### Documentação de Entrega

- `Entrega final/RespostasDados.md` - Explicação das análises e lógica do banco
- `Entrega final/DemoPreparado.md` - Roteiro para vídeo demo
- `Entrega final/DeployCloud.md` - **Guia completo de deploy na cloud** ⭐
- `Entrega final/Deploy.md` - Guia de deploy em VPS/local
- `Entrega final/InsightsAvancados.md` - Guia de uso dos Insights Avançados

---

## 🧪 Testes

```bash
# Testes do backend (se implementados)
cd backend
pytest

# Testes do frontend (se implementados)
cd frontend
npm test
```

---

### Otimizações Implementadas

- Materialized Views para agregações frequentes
- Cache Redis para queries repetidas
- Índices estratégicos no banco
- Lazy loading no frontend

---

## 🔐 Segurança

- CORS configurado para desenvolvimento
- Validação de inputs via Pydantic
- SQL injection prevenido via parametrização
- Sem autenticação (conforme requisitos do desafio)

---

## 🚢 Deploy

### ☁️ Deploy na Cloud (Recomendado para Produção)

**Para deploy completo na cloud, consulte:** [`DeployCloud.md`](./DeployCloud.md)

#### Opção Rápida: Railway.app

```bash
# 1. Instalar Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Deploy
./deploy-cloud.sh railway
```

**No Dashboard Railway:**

1. Adicione serviço **PostgreSQL**
2. Adicione serviço **Redis**
3. Configure variáveis de ambiente:
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `REDIS_URL=${{Redis.REDIS_URL}}`
   - `ENVIRONMENT=production`
4. Para o frontend, configure:
   - `VITE_API_URL=https://${{Backend.RAILWAY_PUBLIC_DOMAIN}}`

#### Opção Rápida: Render.com

1. Acesse [render.com](https://render.com)
2. Conecte seu repositório GitHub
3. Render detectará automaticamente o `render.yaml` na raiz
4. Clique em **"Apply"** e pronto!

**Arquivos de configuração já criados:**

- ✅ `railway.json` - Configuração Railway
- ✅ `render.yaml` - Blueprint Render
- ✅ `deploy-cloud.sh` - Script de deploy universal

**Mais opções:** Veja [`DeployCloud.md`](./DeployCloud.md) para:

- Fly.io
- Vercel + Supabase
- DigitalOcean App Platform

---

### 🐳 Deploy Local (Docker Compose)

```bash
# Iniciar todos os serviços
docker compose up -d

# Gerar dados iniciais
docker compose --profile setup up data-generator
```

**Acesse:**

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Documentação API: http://localhost:8000/docs

### 📖 Deploy Detalhado

Para instruções completas de deploy:

- **Cloud:** [`DeployCloud.md`](./DeployCloud.md) - Guia completo para Railway, Render, Fly.io, etc.
- **VPS/Local:** [`Deploy.md`](./Deploy.md) - Guia para VPS e Docker Compose

---
