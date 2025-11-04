# ☁️ Deploy na Cloud - Guia Completo

Este guia mostra como fazer deploy do Nola Analytics em plataformas cloud populares.

---

## 🎯 Opções de Deploy Cloud

1. [Railway.app](#railwayapp-recomendado) ⭐ Recomendado
2. [Render.com](#rendercom)
3. [Fly.io](#flyio)
4. [Vercel + Supabase](#vercel--supabase)
5. [DigitalOcean App Platform](#digitalocean-app-platform)

---

## 🚂 Railway.app (Recomendado)

### Por que Railway?
- ✅ Setup simples e rápido
- ✅ PostgreSQL e Redis incluídos
- ✅ Deploy automático via GitHub
- ✅ SSL automático
- ✅ Free tier generoso ($5 grátis/mês)

### Passo a Passo Completo

#### 1. Preparação do Projeto

O arquivo `railway.json` já está configurado na raiz do projeto!

#### 2. Deploy do Backend

**Via Dashboard (Recomendado para iniciantes):**

1. Acesse [railway.app](https://railway.app)
2. Faça login com GitHub
3. Clique em **"New Project"**
4. Selecione **"Deploy from GitHub repo"**
5. Escolha seu repositório `nola-god-level`
6. Railway detectará automaticamente o Dockerfile

**Via CLI (Mais rápido):**

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
./deploy-cloud.sh railway
```

#### 3. Adicionar Banco de Dados PostgreSQL

1. No projeto Railway, clique em **"+ New"**
2. Selecione **"Database"** → **"PostgreSQL"**
3. Railway criará automaticamente e fornecerá a URL
4. **Nome do banco:** `challenge_db`
5. **Usuário:** `challenge`

#### 4. Adicionar Redis

1. Clique em **"+ New"**
2. Selecione **"Database"** → **"Redis"**
3. Railway criará e fornecerá a URL automaticamente

#### 5. Configurar Variáveis de Ambiente do Backend

No serviço do backend, vá em **"Variables"** e adicione:

```bash
DATABASE_URL=${{Postgres.DATABASE_URL}}
REDIS_URL=${{Redis.REDIS_URL}}
ENVIRONMENT=production
PORT=8000
```

**Importante:** Use `${{Service.VARIABLE}}` para referenciar serviços internos!

#### 6. Deploy do Frontend

1. Crie um **novo serviço** no mesmo projeto Railway
2. Selecione **"Empty Service"**
3. Configure:

**Build Settings:**
```bash
Root Directory: frontend
Build Command: npm install && npm run build
Start Command: npx serve -s dist -l $PORT
```

**Variáveis de Ambiente:**
```bash
VITE_API_URL=https://${{Backend.RAILWAY_PUBLIC_DOMAIN}}
PORT=3000
```

**Nota:** O frontend já está configurado para usar `import.meta.env.VITE_API_URL` automaticamente!

#### 7. Gerar Dados Iniciais

Após o deploy, você precisa gerar os dados:

**Opção 1: Via Railway CLI (Recomendado)**
```bash
# Conectar ao container do backend
railway run --service backend python scripts/generate_data.py --db-url $DATABASE_URL
```

**Opção 2: Via Dashboard**
1. Vá no serviço backend
2. Clique em **"Shell"**
3. Execute:
```bash
python scripts/generate_data.py --db-url $DATABASE_URL
```

#### 8. Configurar Domínio Customizado

1. No serviço, vá em **"Settings"**
2. Clique em **"Generate Domain"** (grátis) ou adicione domínio customizado
3. Railway fornecerá SSL automaticamente
4. Atualize `VITE_API_URL` no frontend com o novo domínio

### Comandos Úteis Railway

```bash
# Ver logs
railway logs

# Ver status
railway status

# Executar comando no container
railway run --service backend python scheduler.py

# Ver variáveis
railway variables
```

---

## 🎨 Render.com

### Setup Completo

O arquivo `render.yaml` já está configurado na raiz! Render detectará automaticamente.

### Passo a Passo

#### 1. Deploy via Blueprint (Mais Fácil)

1. Acesse [render.com](https://render.com)
2. Faça login com GitHub
3. Clique em **"New +"** → **"Blueprint"**
4. Conecte seu repositório
5. Render detectará o `render.yaml` automaticamente
6. Clique em **"Apply"**
7. Render criará todos os serviços automaticamente!

#### 2. Configurar Variáveis

Após o deploy, Render preencherá automaticamente:
- `DATABASE_URL` → URL do PostgreSQL
- `REDIS_URL` → URL do Redis
- `VITE_API_URL` → URL do backend

#### 3. Gerar Dados

1. Vá no serviço backend
2. Clique em **"Shell"**
3. Execute:
```bash
python scripts/generate_data.py --db-url $DATABASE_URL
```

### Deploy Manual (Alternativa)

Se preferir configurar manualmente:

#### Backend

1. **"New +"** → **"Web Service"**
2. Conecte repositório
3. Configure:
   - **Environment:** Docker
   - **Dockerfile Path:** `docker/Dockerfile.backend`
   - **Docker Context:** `.`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`

#### PostgreSQL

1. **"New +"** → **"PostgreSQL"**
2. Configure:
   - **Name:** `nola-db`
   - **Database:** `challenge_db`
   - **User:** `challenge`
3. Copie a **Internal Database URL**

#### Redis

1. **"New +"** → **"Redis"**
2. Configure:
   - **Name:** `nola-redis`
3. Copie a **Internal Redis URL**

#### Frontend

1. **"New +"** → **"Static Site"**
2. Configure:
   - **Build Command:** `cd frontend && npm install && npm run build`
   - **Publish Directory:** `frontend/dist`

---

## ✈️ Fly.io

### Setup Inicial

```bash
# Instalar Fly CLI
curl -L https://fly.io/install.sh | sh

# Login
fly auth login
```

### Backend

Crie `fly.backend.toml`:

```toml
app = "nola-backend"
primary_region = "gru"

[build]
  dockerfile = "docker/Dockerfile.backend"

[env]
  ENVIRONMENT = "production"

[[services]]
  internal_port = 8000
  protocol = "tcp"

  [[services.ports]]
    port = 80
    handlers = ["http"]
    force_https = true

  [[services.ports]]
    port = 443
    handlers = ["tls", "http"]

  [[services.http_checks]]
    interval = "10s"
    timeout = "2s"
    method = "GET"
    path = "/"
```

**Deploy:**
```bash
# Criar app
fly launch --config fly.backend.toml

# Criar PostgreSQL
fly postgres create --name nola-db --region gru

# Criar Redis
fly redis create --name nola-redis --region gru

# Configurar secrets
fly secrets set DATABASE_URL="$(fly postgres connect -a nola-db -c 'postgresql://challenge:senha@localhost:5432/challenge_db')"
fly secrets set REDIS_URL="$(fly redis connect -a nola-redis)"

# Deploy
fly deploy
```

### Frontend

Crie `fly.frontend.toml`:

```toml
app = "nola-frontend"
primary_region = "gru"

[build]
  dockerfile = "Dockerfile.frontend"

[env]
  VITE_API_URL = "https://nola-backend.fly.dev"

[[services]]
  internal_port = 80
  protocol = "tcp"

  [[services.ports]]
    port = 80
    handlers = ["http"]
    force_https = true

  [[services.ports]]
    port = 443
    handlers = ["tls", "http"]
```

**Deploy:**
```bash
fly launch --config fly.frontend.toml
fly deploy
```

---

## ▲ Vercel + Supabase

### Backend (Vercel)

1. Crie `vercel.json`:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "main.py",
      "use": "@vercel/python"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "main.py"
    }
  ]
}
```

2. Deploy:
```bash
npm i -g vercel
vercel --prod
```

3. Configure variáveis:
```bash
vercel env add DATABASE_URL
vercel env add REDIS_URL
```

### Banco de Dados (Supabase)

1. Acesse [supabase.com](https://supabase.com)
2. Crie novo projeto
3. Execute o schema:
   - Copie conteúdo de `database/schema/database-schema.sql`
   - Cole no SQL Editor do Supabase
   - Execute
4. Copie a connection string
5. Configure no Vercel:
```bash
vercel env add DATABASE_URL
# Cole a connection string
```

### Frontend (Vercel)

1. No dashboard Vercel, **"Add New Project"**
2. Conecte repositório
3. Configure:
   - **Framework Preset:** Vite
   - **Build Command:** `cd frontend && npm install && npm run build`
   - **Output Directory:** `frontend/dist`
   - **Root Directory:** `frontend`

4. Variáveis de ambiente:
```bash
VITE_API_URL=https://seu-backend.vercel.app
```

---

## 🐳 DigitalOcean App Platform

### App Spec (app.yaml)

O arquivo `app.yaml` pode ser criado assim:

```yaml
name: nola-analytics
region: nyc

services:
  - name: backend
    source_dir: /
    github:
      repo: seu-usuario/nola-god-level
      branch: main
    run_command: uvicorn main:app --host 0.0.0.0 --port $PORT
    environment_slug: python
    dockerfile_path: docker/Dockerfile.backend
    http_port: 8000
    instance_count: 1
    instance_size_slug: basic-xxs
    envs:
      - key: DATABASE_URL
        scope: RUN_TIME
        value: ${db.DATABASE_URL}
      - key: REDIS_URL
        scope: RUN_TIME
        value: ${redis.REDIS_URL}
      - key: ENVIRONMENT
        scope: RUN_TIME
        value: production

  - name: frontend
    source_dir: /frontend
    github:
      repo: seu-usuario/nola-god-level
      branch: main
    run_command: npm run build && npx serve -s dist -l $PORT
    environment_slug: node-js
    build_command: npm install && npm run build
    http_port: 3000
    instance_count: 1
    instance_size_slug: basic-xxs
    envs:
      - key: VITE_API_URL
        scope: RUN_TIME
        value: ${backend.PUBLIC_URL}

databases:
  - name: db
    engine: PG
    version: "15"
    production: false
    cluster_name: nola-db
    db_name: challenge_db
    db_user: challenge

redis:
  - name: redis
    engine: REDIS
    version: "7"
    production: false
```

**Deploy:**
```bash
# Via CLI
doctl apps create --spec app.yaml

# Ou via Dashboard
# 1. Acesse App Platform
# 2. Create App
# 3. Import from GitHub
# 4. Selecione o app.yaml
```

---

## 🚀 Script de Deploy Universal

Use o script `deploy-cloud.sh`:

```bash
# Dar permissão
chmod +x deploy-cloud.sh

# Deploy Railway
./deploy-cloud.sh railway

# Deploy Render (via dashboard)
./deploy-cloud.sh render

# Deploy Fly.io
./deploy-cloud.sh fly

# Deploy Vercel
./deploy-cloud.sh vercel
```

---

## 📝 Checklist de Deploy Cloud

Antes de fazer deploy:

- [ ] Repositório no GitHub/GitLab
- [ ] Variáveis de ambiente configuradas
- [ ] Banco de dados criado
- [ ] Redis configurado (se necessário)
- [ ] Frontend configurado com `VITE_API_URL`
- [ ] Backend configurado com `DATABASE_URL` e `REDIS_URL`
- [ ] Domínio configurado (opcional)
- [ ] SSL/HTTPS ativo
- [ ] CORS configurado no backend
- [ ] Dados iniciais gerados
- [ ] Testes realizados

---

## 🔧 Configurações Importantes

### CORS no Backend

O `main.py` já tem CORS configurado para `origins = ["*"]`, que funciona para desenvolvimento.

**Para produção, atualize para:**

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://seu-frontend.railway.app",
        "https://seu-frontend.onrender.com",
        "https://seu-dominio.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Variáveis de Ambiente por Plataforma

**Railway:**
```bash
DATABASE_URL=${{Postgres.DATABASE_URL}}
REDIS_URL=${{Redis.REDIS_URL}}
VITE_API_URL=https://${{Backend.RAILWAY_PUBLIC_DOMAIN}}
```

**Render:**
```bash
DATABASE_URL=<from PostgreSQL service>
REDIS_URL=<from Redis service>
VITE_API_URL=https://nola-backend.onrender.com
```

**Fly.io:**
```bash
DATABASE_URL=$(fly postgres connect -a nola-db)
REDIS_URL=$(fly redis connect -a nola-redis)
VITE_API_URL=https://nola-backend.fly.dev
```

---

## 🐛 Troubleshooting Cloud

### Problema: Backend não conecta ao banco

**Solução:**
- ✅ Use a **Internal Database URL** (não a pública)
- ✅ Railway/Render: Use `${{Service.VARIABLE}}` para variáveis internas
- ✅ Verifique se o banco está na mesma região/network
- ✅ Verifique se a senha está correta

### Problema: Frontend não encontra API

**Solução:**
- ✅ Verifique `VITE_API_URL` está configurada corretamente
- ✅ Use variáveis de ambiente do serviço
- ✅ Rebuild o frontend após mudar variáveis (`npm run build`)
- ✅ Verifique se a URL tem `https://` (não `http://`)

### Problema: CORS Error

**Solução:**
- ✅ Adicione a URL do frontend no `allow_origins` do backend
- ✅ Verifique se está usando `https://` (não `http://`)
- ✅ Certifique-se que `allow_credentials=True` está configurado

### Problema: Timeout nas queries

**Solução:**
- ✅ Aumente o timeout do serviço (Railway: 300s, Render: 600s)
- ✅ Verifique se Materialized Views estão sendo atualizadas
- ✅ Considere usar cache mais agressivo
- ✅ Verifique logs do scheduler

---

## 💰 Comparação de Custos

| Plataforma | Free Tier | Custo Mensal Estimado |
|------------|-----------|------------------------|
| Railway    | $5 grátis | $10-20 (small) |
| Render     | Limitado  | $7-25 (starter) |
| Fly.io     | Generoso  | $5-15 (shared) |
| Vercel     | Muito bom | $0-20 (pro) |
| DigitalOcean | $200 crédito | $12+ (basic) |

---

## 🎯 Recomendação Final

**Para começar rápido:** 🚂 Railway.app
- ✅ Setup mais simples
- ✅ Free tier generoso ($5/mês)
- ✅ Deploy automático via GitHub
- ✅ PostgreSQL e Redis incluídos

**Para produção:** 🎨 Render.com ou ✈️ Fly.io
- ✅ Mais controle
- ✅ Melhor para escalar
- ✅ Mais opções de configuração

---

## 📚 Arquivos de Configuração Criados

- ✅ `railway.json` - Configuração Railway
- ✅ `render.yaml` - Blueprint Render
- ✅ `deploy-cloud.sh` - Script de deploy universal
- ✅ `Dockerfile.frontend` - Docker para frontend
- ✅ Frontend configurado com `VITE_API_URL`

---

**Última atualização**: Novembro 2024
