#!/bin/bash

PLATFORM=$1

if [ -z "$PLATFORM" ]; then
    echo "❌ Uso: ./deploy-cloud.sh [railway|render|fly|vercel]"
    echo ""
    echo "Plataformas disponíveis:"
    echo "  railway  - Railway.app (recomendado para iniciantes)"
    echo "  render   - Render.com (boa para produção)"
    echo "  fly      - Fly.io (mais controle)"
    echo "  vercel   - Vercel (ótimo para frontend)"
    exit 1
fi

case $PLATFORM in
    railway)
        echo "🚂 Deployando para Railway..."
        
        if ! command -v railway &> /dev/null; then
            echo "📦 Instalando Railway CLI..."
            npm install -g @railway/cli
        fi
        
        echo "🔐 Faça login no Railway..."
        railway login
        
        echo "📤 Fazendo deploy..."
        railway up
        
        echo "✅ Deploy concluído!"
        echo "💡 Configure as variáveis de ambiente no dashboard Railway"
        ;;
    
    render)
        echo "🎨 Deploy via Render..."
        echo ""
        echo "1. Acesse https://render.com"
        echo "2. Faça login com GitHub"
        echo "3. Clique em 'New +' → 'Blueprint'"
        echo "4. Conecte seu repositório"
        echo "5. Render detectará automaticamente o render.yaml"
        echo ""
        echo "📝 O arquivo render.yaml já está configurado na raiz do projeto"
        ;;
    
    fly)
        echo "✈️ Deployando para Fly.io..."
        
        if ! command -v fly &> /dev/null; then
            echo "📦 Instalando Fly CLI..."
            curl -L https://fly.io/install.sh | sh
        fi
        
        echo "🔐 Faça login no Fly.io..."
        fly auth login
        
        echo "📤 Criando app..."
        fly launch
        
        echo "✅ Siga as instruções na tela para completar o deploy"
        ;;
    
    vercel)
        echo "▲ Deployando para Vercel..."
        
        if ! command -v vercel &> /dev/null; then
            echo "📦 Instalando Vercel CLI..."
            npm install -g vercel
        fi
        
        echo "📤 Fazendo deploy..."
        vercel --prod
        
        echo "✅ Deploy concluído!"
        ;;
    
    *)
        echo "❌ Plataforma não suportada: $PLATFORM"
        echo ""
        echo "Plataformas disponíveis: railway, render, fly, vercel"
        exit 1
        ;;
esac

