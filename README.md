# Nola Analytics

Sistema de analytics para restaurantes. A ideia é simples: donos de restaurantes têm um monte de dados mas não conseguem extrair insights úteis. Esse sistema resolve isso.

---

## Instalação

### Pré-requisitos

- Docker e Docker Compose instalados ([baixar aqui](https://www.docker.com/products/docker-desktop))
- Isso é tudo! Não precisa de Python ou Node.js instalados localmente se for rodar tudo no Docker.

### Passo a Passo da Instalação

Se você acabou de clonar o repositório, aqui vai o passo a passo completo:

1. **Clone o repositório** (se ainda não fez isso):
   ```bash
   git clone <url-do-repositorio>
   cd Nola-Desafio
   ```

2. **Suba o banco de dados primeiro**:
   ```bash
   docker compose up -d postgres cache
   ```
   
   Isso vai criar o PostgreSQL e o Redis. Aguarde uns 10 segundos para o banco ficar pronto.

3. **Gere os dados iniciais**:
   ```bash
   docker compose run --rm data-generator
   ```
   
   Isso gera 500k+ vendas de 24 meses. Vai demorar uns 5-10 minutos, então é bom tomar um café enquanto isso. Você vai ver o progresso no terminal.

4. **Verifique se os dados foram gerados**:
   ```bash
   docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT COUNT(*) FROM sales;"
   ```
   
   Deve mostrar algo em torno de 500k registros.

5. **Suba todo o resto**:
   ```bash
   docker compose up -d
   ```
   
   Isso vai subir o backend, o scheduler e o frontend.

6. **Aguarde alguns segundos** e verifique se tudo está rodando:
   ```bash
   docker compose ps
   ```
   
   Você deve ver todos os serviços com status "Up":
   - `godlevel-db` (PostgreSQL)
   - `godlevel-cache` (Redis)
   - `godlevel-api` (Backend FastAPI)
   - `godlevel-scheduler` (Agendador de tarefas)
   - `godlevel-frontend` (Frontend React)

7. **Acesse a aplicação**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs (Swagger): http://localhost:8000/docs
   - PgAdmin (opcional): http://localhost:5050 (use `docker compose --profile tools up -d pgadmin` para ativar)

Pronto! Agora você tem o sistema rodando completo.

---

## Próximas Vezes

Se você já rodou uma vez e só quer subir tudo de novo:

```bash
docker compose up -d
```

Pronto. Tudo volta a funcionar.

---

## Comandos Úteis

### Ver logs

```bash
# Todos os serviços
docker compose logs -f

# Só do backend
docker compose logs -f backend

# Só do frontend
docker compose logs -f frontend

# Só do scheduler
docker compose logs -f scheduler
```

### Parar tudo

```bash
# Para mas mantém os dados (volumes)
docker compose down

# Para e apaga tudo, incluindo banco de dados
docker compose down -v
```

### Reiniciar um serviço específico

```bash
docker compose restart backend
docker compose restart frontend
```

### Rebuild uma imagem (se mudou código)

```bash
docker compose build --no-cache backend
docker compose build --no-cache frontend
docker compose up -d
```

### Acessar o banco de dados

```bash
docker compose exec postgres psql -U challenge -d challenge_db
```

### Limpar cache do Redis

```bash
docker compose exec cache redis-cli FLUSHALL
```

### Gerar dados novamente (apaga os atuais)

Se você quiser regenerar os dados do zero:

```bash
docker compose down -v  # CUIDADO: apaga tudo!
docker compose up -d postgres cache
docker compose run --rm data-generator
docker compose up -d
```

---

## O Que Isso Faz?

### Para quem usa (dono de restaurante)

É um dashboard que mostra:
- Faturamento do mês, vendas, ticket médio
- Gráficos customizados que você cria sem escrever código
- Comparação entre lojas
- Análise de margem de lucro por produto
- Controle de estoque com alertas
- Insights avançados: customizações mais pedidas, análise de delivery, produtos que vendem juntos, jornada do cliente, previsões de demanda

Tudo isso em menos de 5 minutos para as tarefas principais.

### Funcionalidades Principais

1. **Dashboard Principal** (`/`)
   - KPIs principais (faturamento, vendas, ticket médio)
   - Gráficos de faturamento, vendas, canais
   - Filtra por período e tipo de loja

2. **Explorar** (`/explorar`)
   - Cria gráficos customizados
   - Seleciona métricas, dimensões, filtros
   - Salva para usar depois

3. **Vista Detalhada** (`/vista-detalhada`)
   - Vê gráficos salvos
   - Edita ou exporta

4. **Margem de Lucro** (`/margem-lucro`)
   - Análise de custos e margens por produto
   - Visualização de lucratividade

5. **Estoque** (`/estoque`)
   - Controle de estoque por loja
   - Alertas de baixo estoque

6. **Insights Avançados** (`/insights-avancados`)
   - **Customizações**: Quais complementos são mais pedidos
   - **Delivery**: Análise geoespacial de entregas
   - **Market Basket**: Produtos comprados juntos
   - **Jornada do Cliente**: Segmentação RFM, lifetime value
   - **Previsões**: Previsão de demanda futura

---

## Problemas Comuns

### Frontend não conecta no backend

**O que fazer**:
1. Verifique se o backend está rodando:
   ```bash
   docker compose ps backend
   ```
2. Se não estiver, inicie:
   ```bash
   docker compose up -d backend
   ```
3. Veja os logs para entender o erro:
   ```bash
   docker compose logs backend | tail -50
   ```
4. Verifique se a porta 8000 está livre:
   ```bash
   lsof -i :8000  # Linux/Mac
   ```

### Backend retorna erro 500

**O que fazer**:
1. Veja os logs detalhados:
   ```bash
   docker compose logs backend | tail -50
   ```
2. Verifique se o banco está acessível:
   ```bash
   docker compose exec postgres pg_isready -U challenge
   ```
3. Verifique se o Redis está acessível:
   ```bash
   docker compose exec cache redis-cli ping
   ```
   Deve retornar `PONG`.
4. Reinicie o backend:
   ```bash
   docker compose restart backend
   ```

### Dashboard vazio / Sem dados

**O que fazer**:
1. Verifique se há dados:
   ```bash
   docker compose exec postgres psql -U challenge -d challenge_db -c "SELECT COUNT(*) FROM sales;"
   ```
2. Se retornar 0, gere os dados:
   ```bash
   docker compose run --rm data-generator
   ```
3. Aguarde alguns minutos (a geração pode demorar)

### Frontend não carrega

**O que fazer**:
1. Verifique se o serviço está rodando:
   ```bash
   docker compose ps frontend
   ```
2. Veja os logs:
   ```bash
   docker compose logs frontend
   ```
3. Rebuild o frontend:
   ```bash
   docker compose build --no-cache frontend
   docker compose up -d frontend
   ```

### Porta já em uso

**O que fazer**:
1. Identifique qual processo está usando:
   ```bash
   lsof -i :8000  # Backend
   lsof -i :3000  # Frontend
   lsof -i :5432  # PostgreSQL
   ```
2. Pare o processo ou altere a porta no `docker-compose.yml`

### Queries lentas

**O que fazer**:
1. Verifique se as Materialized Views foram atualizadas:
   ```bash
   docker compose logs scheduler
   ```
2. Atualize manualmente (se necessário):
   ```bash
   docker compose exec postgres psql -U challenge -d challenge_db -c "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_kpi_summary_hourly;"
   ```

---

## Estrutura do Projeto

```
Nola-Desafio/
├── backend/              # API em FastAPI (Python)
│   ├── api/              # Rotas da API
│   ├── services/         # Lógica de negócio
│   ├── models/           # Modelos de dados
│   └── core/             # Repositórios (DB, Cache)
├── frontend/             # Interface em React + TypeScript
│   ├── src/
│   │   ├── pages/        # Páginas da aplicação
│   │   ├── components/   # Componentes reutilizáveis
│   │   ├── hooks/        # Custom hooks
│   │   └── services/     # Serviços de API
├── database/             # Scripts SQL e migrações
│   ├── schema/           # Schema inicial
│   └── migrations/       # Migrações
├── scripts/              # Scripts utilitários
│   └── generate_data.py  # Gerador de dados
├── docker/               # Dockerfiles
├── docker-compose.yml    # Configuração Docker Compose
├── main.py              # Entry point do backend
└── scheduler.py         # Agendador de tarefas
```

---

## Tecnologias

**Frontend:**
- React 18 + TypeScript
- Material-UI (MUI)
- Recharts (gráficos)
- TanStack Query (cache e fetching)
- Vite (build tool)

**Backend:**
- FastAPI (Python)
- PostgreSQL 15
- Redis (cache)
- APScheduler (tarefas agendadas)

**Infra:**
- Docker & Docker Compose
- Nginx (produção, no frontend)

---

## Performance

- Queries simples: < 100ms
- Queries complexas: < 500ms
- Análises avançadas: < 2s

Isso graças a:
- Materialized Views (pré-cálculo de agregações)
- Cache Redis (queries repetidas)
- Índices estratégicos no banco

---

## Desenvolvimento Local (Opcional)

Se preferir rodar backend e frontend localmente (sem Docker) para desenvolvimento:

### Backend Local

1. **Pré-requisitos**:
   - Python 3.10+
   - PostgreSQL rodando (pode usar Docker apenas para o banco)
   - Redis rodando (pode usar Docker apenas para o cache)

2. **Configure o ambiente**:
   ```bash
   # Crie um arquivo .env na raiz do projeto
   DATABASE_URL=postgresql://challenge:challenge_2024@localhost:5432/challenge_db
   REDIS_URL=redis://localhost:6379
   ```

3. **Instale as dependências**:
   ```bash
   pip install -r requirements.txt
   pip install -r dev-requirements.txt
   ```

4. **Inicie o backend**:
   ```bash
   # Na raiz do projeto (onde está main.py)
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

5. **Inicie o scheduler** (em outro terminal):
   ```bash
   python scheduler.py
   ```

### Frontend Local

1. **Configure a URL da API**:
   ```bash
   cd frontend
   # Crie um arquivo .env.local
   echo "VITE_API_URL=http://localhost:8000" > .env.local
   ```

2. **Instale as dependências**:
   ```bash
   npm install
   ```

3. **Inicie o servidor de desenvolvimento**:
   ```bash
   npm run dev
   ```

---

## Documentação

### Documentação do Desafio

Tem documentação detalhada em `Descricoes/`:
- `PROBLEMA.md` - O problema que estamos resolvendo
- `DADOS.md` - Estrutura dos dados
- `QUICKSTART.md` - Guia rápido
- `FAQ.md` - Perguntas frequentes

### Documentação de Entrega

Para entrega, veja `Entrega final/`:
- `README.md` - Guia completo
- `RespostasDados.md` - Explicação das análises e lógica do banco
- `DemoPreparado.md` - Roteiro para vídeo
- `Deploy.md` - Guia de deploy local/VPS
- `DeployCloud.md` - Guia de deploy em nuvem
- `InsightsAvancados.md` - Detalhes das análises avançadas

---

## Deploy

Para desenvolvimento local, `docker compose up -d` já resolve.

Para produção:
- **VPS/Local**: Veja `Entrega final/Deploy.md`
- **Cloud (Railway, Render, Fly.io, etc.)**: Veja `Entrega final/DeployCloud.md`

---

## Variáveis de Ambiente

### Backend (já configurado no docker-compose)

```env
DATABASE_URL=postgresql://challenge:challenge_2024@postgres:5432/challenge_db
REDIS_URL=redis://cache:6379
```

### Frontend (já configurado no docker-compose)

```env
VITE_API_URL=http://localhost:8000
```

Se você rodar o frontend localmente, pode precisar ajustar para `http://localhost:8000` dependendo da sua configuração.

---

## Ordem de Inicialização

O `docker-compose.yml` já cuida disso automaticamente com `depends_on`, mas se você quiser entender a ordem:

1. **PostgreSQL** (banco de dados)
2. **Redis** (cache)
3. **Backend** (API)
4. **Scheduler** (atualização de views)
5. **Frontend** (interface)

---

## Ainda com Problemas?

1. **Verifique os logs**: `docker compose logs`
2. **Reinicie tudo**: `docker compose down && docker compose up -d`
3. **Limpe volumes**: `docker compose down -v` (CUIDADO: apaga dados!)
4. **Reconstrua imagens**: `docker compose build --no-cache`
5. **Verifique a documentação**: Veja `Descricoes/` e `Entrega final/`

---

## Sobre

Desenvolvido como parte do God Level Coder Challenge.

A ideia era criar algo que realmente resolvesse o problema de donos de restaurantes que têm dados mas não conseguem usá-los. Então implementei análises que vão além do básico, pensando em casos de uso reais.

---

**Precisa de ajuda?** Olha os logs primeiro (`docker compose logs`). Se não resolver, a documentação em `Descricoes/` e `Entrega final/` tem mais detalhes.
