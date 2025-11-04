# 🚀 Guia Completo de Deploy - Nola Analytics

Este guia fornece instruções passo a passo e scripts prontos para fazer deploy da aplicação em produção.

> **💡 Para deploy na Cloud, consulte o [DeployCloud.md](./DeployCloud.md) com instruções detalhadas para Railway, Render, Fly.io e outras plataformas.**

---

## 📋 Índice

1. [Deploy Rápido (Docker Compose)](#deploy-rápido-docker-compose)
2. [Deploy em VPS (Ubuntu/Debian)](#deploy-em-vps-ubuntudebian)
3. [Deploy em Cloud ⭐](#deploy-em-cloud) → **[Ver Guia Completo](./DeployCloud.md)**
4. [Scripts Automatizados](#scripts-automatizados)
5. [Troubleshooting](#troubleshooting)

---

## 🎯 Deploy Rápido (Docker Compose)

### Para Ambiente Local/Desenvolvimento

```bash
# 1. Clone o repositório
git clone <seu-repositorio>
cd nola-god-level

# 2. Inicie todos os serviços
docker compose up -d

# 3. Gere os dados iniciais
docker compose --profile setup up data-generator

# 4. Acesse a aplicação
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000
# PgAdmin: http://localhost:5050 (perfil tools)
```

### Para Produção

```bash
# 1. Configure variáveis de ambiente
export POSTGRES_PASSWORD="sua_senha_forte_aqui"
export ENVIRONMENT="production"

# 2. Inicie serviços (sem reload para produção)
docker compose -f docker-compose.yml up -d

# 3. Gere dados
docker compose --profile setup up data-generator

# 4. Verifique logs
docker compose logs -f
```

---

## 🖥️ Deploy em VPS (Ubuntu/Debian)

### Script de Setup Completo

Crie o arquivo `deploy.sh` na raiz do projeto:

```bash
#!/bin/bash
set -e

echo "🚀 Iniciando deploy do Nola Analytics..."

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Atualizar sistema
echo -e "${YELLOW}1. Atualizando sistema...${NC}"
sudo apt update && sudo apt upgrade -y

# 2. Instalar dependências
echo -e "${YELLOW}2. Instalando dependências...${NC}"
sudo apt install -y curl git nginx certbot python3-certbot-nginx

# 3. Instalar Docker
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}3. Instalando Docker...${NC}"
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
else
    echo -e "${GREEN}Docker já instalado${NC}"
fi

# 4. Instalar Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo -e "${YELLOW}4. Instalando Docker Compose...${NC}"
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
else
    echo -e "${GREEN}Docker Compose já instalado${NC}"
fi

# 5. Configurar variáveis de ambiente
echo -e "${YELLOW}5. Configurando variáveis de ambiente...${NC}"
if [ ! -f .env ]; then
    read -sp "Digite a senha do PostgreSQL: " POSTGRES_PASSWORD
    echo
    cat > .env << EOF
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
DATABASE_URL=postgresql://challenge:${POSTGRES_PASSWORD}@postgres:5432/challenge_db
REDIS_URL=redis://cache:6379
ENVIRONMENT=production
EOF
    echo -e "${GREEN}Arquivo .env criado${NC}"
else
    echo -e "${GREEN}Arquivo .env já existe${NC}"
fi

# 6. Iniciar serviços
echo -e "${YELLOW}6. Iniciando serviços Docker...${NC}"
docker compose up -d

# 7. Aguardar banco estar pronto
echo -e "${YELLOW}7. Aguardando banco de dados...${NC}"
sleep 10

# 8. Gerar dados iniciais
echo -e "${YELLOW}8. Gerando dados iniciais...${NC}"
docker compose --profile setup up data-generator

# 9. Configurar Nginx
echo -e "${YELLOW}9. Configurando Nginx...${NC}"
read -p "Digite seu domínio (ou pressione Enter para pular): " DOMAIN

if [ ! -z "$DOMAIN" ]; then
    sudo tee /etc/nginx/sites-available/nola-analytics > /dev/null << EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    # Frontend
    location / {
        proxy_pass http://localhost:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

    sudo ln -sf /etc/nginx/sites-available/nola-analytics /etc/nginx/sites-enabled/
    sudo nginx -t
    sudo systemctl reload nginx

    echo -e "${YELLOW}10. Configurando SSL (Let's Encrypt)...${NC}"
    sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} --non-interactive --agree-tos --email admin@${DOMAIN}
fi

echo -e "${GREEN}✅ Deploy concluído com sucesso!${NC}"
echo -e "${GREEN}Frontend: http://localhost:5173${NC}"
echo -e "${GREEN}Backend: http://localhost:8000${NC}"
```

**Como usar:**

```bash
# Dar permissão de execução
chmod +x deploy.sh

# Executar
./deploy.sh
```

---

## ☁️ Deploy em Cloud

**📖 Para instruções completas de deploy na cloud, consulte o [DeployCloud.md](./DeployCloud.md)**

### Opção Rápida: Railway.app (Recomendado)

**1. Instale o Railway CLI:**
```bash
npm install -g @railway/cli
```

**2. Faça login:**
```bash
railway login
```

**3. Deploy:**
```bash
./deploy-cloud.sh railway
```

**4. Configure no Dashboard Railway:**
- Adicione serviço PostgreSQL
- Adicione serviço Redis
- Configure variáveis de ambiente:
  - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
  - `REDIS_URL=${{Redis.REDIS_URL}}`
  - `ENVIRONMENT=production`

### Opção Rápida: Render.com

**1. Acesse [render.com](https://render.com)**
**2. Conecte seu repositório GitHub**
**3. Render detectará automaticamente o `render.yaml`**
**4. Clique em "Apply"**

O arquivo `render.yaml` já está configurado na raiz do projeto!

### Outras Plataformas

- **Fly.io**: `./deploy-cloud.sh fly`
- **Vercel**: `./deploy-cloud.sh vercel`
- **DigitalOcean**: Veja [DeployCloud.md](./DeployCloud.md)

---

## 📜 Scripts Automatizados

### Script de Atualização (update.sh)

```bash
#!/bin/bash
set -e

echo "🔄 Atualizando aplicação..."

# Pull do repositório
git pull origin main

# Rebuild dos containers
docker compose build --no-cache

# Reiniciar serviços
docker compose down
docker compose up -d

# Verificar status
docker compose ps

echo "✅ Atualização concluída!"
```

### Script de Backup (backup.sh)

```bash
#!/bin/bash
set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/backup_${TIMESTAMP}.sql"

mkdir -p ${BACKUP_DIR}

echo "💾 Fazendo backup do banco de dados..."

docker compose exec -T postgres pg_dump -U challenge challenge_db > ${BACKUP_FILE}

echo "✅ Backup salvo em: ${BACKUP_FILE}"

# Manter apenas os últimos 7 backups
ls -t ${BACKUP_DIR}/*.sql | tail -n +8 | xargs rm -f

echo "✅ Backup concluído!"
```

### Script de Restauração (restore.sh)

```bash
#!/bin/bash
set -e

if [ -z "$1" ]; then
    echo "❌ Uso: ./restore.sh <arquivo_backup.sql>"
    exit 1
fi

BACKUP_FILE=$1

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Arquivo não encontrado: $BACKUP_FILE"
    exit 1
fi

echo "🔄 Restaurando backup..."

docker compose exec -T postgres psql -U challenge -d challenge_db < ${BACKUP_FILE}

echo "✅ Restauração concluída!"
```

### Script de Monitoramento (healthcheck.sh)

```bash
#!/bin/bash

echo "🏥 Verificando saúde dos serviços..."

# Verificar containers
if docker compose ps | grep -q "Up"; then
    echo "✅ Containers rodando"
else
    echo "❌ Alguns containers estão parados"
fi

# Verificar banco de dados
if docker compose exec -T postgres pg_isready -U challenge > /dev/null 2>&1; then
    echo "✅ Banco de dados acessível"
else
    echo "❌ Banco de dados não está respondendo"
fi

# Verificar Redis
if docker compose exec -T cache redis-cli ping > /dev/null 2>&1; then
    echo "✅ Redis acessível"
else
    echo "❌ Redis não está respondendo"
fi

# Verificar API
if curl -f http://localhost:8000/ > /dev/null 2>&1; then
    echo "✅ API respondendo"
else
    echo "❌ API não está respondendo"
fi

# Verificar Frontend
if curl -f http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Frontend respondendo"
else
    echo "❌ Frontend não está respondendo"
fi
```

---

## 🐳 Docker Compose para Produção

Crie `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    container_name: nola-db-prod
    environment:
      POSTGRES_DB: challenge_db
      POSTGRES_USER: challenge
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/schema/database-schema.sql:/docker-entrypoint-initdb.d/01-schema.sql
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U challenge -d challenge_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  cache:
    image: redis:7-alpine
    container_name: nola-cache-prod
    restart: unless-stopped
    volumes:
      - redis_data:/data

  backend:
    container_name: nola-api-prod
    build:
      context: .
      dockerfile: docker/Dockerfile.backend
    ports:
      - "8000:8000"
    command: uvicorn main:app --host 0.0.0.0 --port 8000
    volumes:
      - .:/app
    depends_on:
      postgres:
        condition: service_healthy
      cache:
        condition: service_started
    environment:
      DATABASE_URL: "postgresql://challenge:${POSTGRES_PASSWORD}@postgres:5432/challenge_db"
      REDIS_URL: "redis://cache:6379"
      ENVIRONMENT: production
    restart: unless-stopped

  scheduler:
    container_name: nola-scheduler-prod
    build:
      context: .
      dockerfile: docker/Dockerfile.backend
    command: python scheduler.py
    volumes:
      - .:/app
    depends_on:
      postgres:
        condition: service_healthy
      cache:
        condition: service_started
    environment:
      DATABASE_URL: "postgresql://challenge:${POSTGRES_PASSWORD}@postgres:5432/challenge_db"
      REDIS_URL: "redis://cache:6379"
      ENVIRONMENT: production
    restart: unless-stopped

volumes:
  postgres_data:
    driver: local
  redis_data:
    driver: local
```

**Uso:**

```bash
docker compose -f docker-compose.prod.yml up -d
```

---

## 🔧 Configuração de Variáveis de Ambiente

### Arquivo .env de Produção

```bash
# Banco de Dados
POSTGRES_PASSWORD=sua_senha_forte_aqui
DATABASE_URL=postgresql://challenge:sua_senha_forte_aqui@postgres:5432/challenge_db

# Cache
REDIS_URL=redis://cache:6379

# Ambiente
ENVIRONMENT=production

# Frontend (se necessário)
VITE_API_URL=https://seu-backend.com
```

### Segurança

**⚠️ IMPORTANTE:**
- Nunca commite o arquivo `.env` no Git
- Use senhas fortes (mínimo 16 caracteres)
- Rotacione senhas regularmente
- Use secrets management em produção (AWS Secrets Manager, HashiCorp Vault, etc.)

---

## 🔍 Troubleshooting

### Problema: Containers não iniciam

```bash
# Verificar logs
docker compose logs

# Verificar status
docker compose ps

# Reiniciar serviços
docker compose restart
```

### Problema: Banco de dados não conecta

```bash
# Verificar se o banco está rodando
docker compose exec postgres pg_isready -U challenge

# Verificar logs do banco
docker compose logs postgres

# Testar conexão manual
docker compose exec postgres psql -U challenge -d challenge_db
```

### Problema: Frontend não carrega

```bash
# Verificar se o frontend está rodando
curl http://localhost:5173

# Verificar logs
docker compose logs frontend

# Rebuild do frontend
cd frontend
npm install
npm run build
```

### Problema: API retorna 500

```bash
# Verificar logs do backend
docker compose logs backend

# Verificar se o banco está acessível
docker compose exec backend python -c "from backend.core.database.postgres_repository import PostgresRepository; repo = PostgresRepository(); print(repo.check_connection())"

# Verificar cache
docker compose exec cache redis-cli ping
```

### Limpar tudo e recomeçar

```bash
# Parar todos os containers
docker compose down

# Remover volumes (⚠️ apaga dados!)
docker compose down -v

# Rebuild completo
docker compose build --no-cache
docker compose up -d
```

---

## 📊 Monitoramento

### Verificar Uso de Recursos

```bash
# Uso de CPU e memória
docker stats

# Espaço em disco
df -h
docker system df
```

### Logs em Tempo Real

```bash
# Todos os serviços
docker compose logs -f

# Serviço específico
docker compose logs -f backend
docker compose logs -f frontend
```

### Health Checks

```bash
# Executar script de health check
chmod +x healthcheck.sh
./healthcheck.sh
```

---

## 🔄 Atualizações e Manutenção

### Atualizar Aplicação

```bash
# 1. Fazer backup
./backup.sh

# 2. Atualizar código
git pull origin main

# 3. Rebuild e restart
docker compose build
docker compose up -d

# 4. Verificar se está tudo funcionando
./healthcheck.sh
```

### Adicionar Mais Dados

```bash
# Gerar novos dados
docker compose --profile setup up data-generator
```

### Limpar Cache

```bash
# Limpar cache do Redis
docker compose exec cache redis-cli FLUSHALL
```

---

## 📝 Checklist de Deploy

Antes de fazer deploy em produção, verifique:

- [ ] Senhas fortes configuradas no `.env`
- [ ] Arquivo `.env` não está no Git (adicionado ao `.gitignore`)
- [ ] Domínio configurado (se aplicável)
- [ ] SSL/HTTPS configurado (certbot)
- [ ] Firewall configurado (portas 80, 443 abertas)
- [ ] Backup automático configurado
- [ ] Monitoramento configurado
- [ ] Logs sendo coletados
- [ ] Documentação de acesso salva em local seguro
- [ ] Testes realizados em ambiente de staging

---

## 🆘 Suporte

Se encontrar problemas:

1. **Verifique os logs**: `docker compose logs`
2. **Execute health check**: `./healthcheck.sh`
3. **Consulte a documentação**: `docs/DEPLOY.md`
4. **Verifique issues no repositório**

---

## 📚 Comandos Úteis

```bash
# Iniciar serviços
docker compose up -d

# Parar serviços
docker compose down

# Ver logs
docker compose logs -f

# Rebuild específico
docker compose build backend

# Entrar no container
docker compose exec backend bash
docker compose exec postgres psql -U challenge -d challenge_db

# Verificar status
docker compose ps

# Limpar tudo
docker compose down -v
docker system prune -a
```

---

**Última atualização**: Novembro 2024

**Versão**: 1.0.0

