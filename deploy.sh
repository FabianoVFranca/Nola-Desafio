#!/bin/bash
set -e

echo "🚀 Iniciando deploy do Nola Analytics..."

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}1. Atualizando sistema...${NC}"
sudo apt update && sudo apt upgrade -y

echo -e "${YELLOW}2. Instalando dependências...${NC}"
sudo apt install -y curl git nginx certbot python3-certbot-nginx

if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}3. Instalando Docker...${NC}"
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
else
    echo -e "${GREEN}Docker já instalado${NC}"
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${YELLOW}4. Instalando Docker Compose...${NC}"
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
else
    echo -e "${GREEN}Docker Compose já instalado${NC}"
fi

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

echo -e "${YELLOW}6. Iniciando serviços Docker...${NC}"
docker compose up -d

echo -e "${YELLOW}7. Aguardando banco de dados...${NC}"
sleep 10

echo -e "${YELLOW}8. Gerando dados iniciais...${NC}"
docker compose --profile setup up data-generator

read -p "Digite seu domínio (ou pressione Enter para pular): " DOMAIN

if [ ! -z "$DOMAIN" ]; then
    echo -e "${YELLOW}9. Configurando Nginx...${NC}"
    sudo tee /etc/nginx/sites-available/nola-analytics > /dev/null << EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    location / {
        proxy_pass http://localhost:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }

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

    echo -e "${YELLOW}10. Configurando SSL...${NC}"
    sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} --non-interactive --agree-tos --email admin@${DOMAIN}
fi

echo -e "${GREEN}✅ Deploy concluído com sucesso!${NC}"
echo -e "${GREEN}Frontend: http://localhost:5173${NC}"
echo -e "${GREEN}Backend: http://localhost:8000${NC}"

