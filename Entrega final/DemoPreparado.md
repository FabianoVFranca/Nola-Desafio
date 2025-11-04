# 🎬 Roteiro de Demo - Nola Analytics

**Duração**: 5-10 minutos  
**Objetivo**: Demonstrar a solução completa de analytics para restaurantes

---

## 📋 Estrutura do Vídeo

### 1. Introdução (30s - 1min)

**O que falar:**
- "Olá! Sou [seu nome] e vou apresentar a solução Nola Analytics"
- "Uma plataforma completa de analytics para restaurantes que permite explorar dados, criar visualizações customizadas e obter insights acionáveis"
- "A solução foi desenvolvida para resolver o problema de donos de restaurantes que têm dados mas não conseguem extrair insights personalizados"

**O que mostrar:**
- Tela inicial do dashboard
- Demonstre que a aplicação está rodando

---

### 2. Visão Geral do Sistema (1min - 2min)

**O que falar:**
- "Vou começar mostrando a estrutura geral da solução"
- "Temos um frontend React, backend FastAPI, e banco PostgreSQL com dados realistas"

**O que mostrar:**
- Abra o terminal e mostre `docker compose ps`
- Explique rapidamente a arquitetura:
  - Frontend na porta 3000
  - Backend na porta 8000
  - Banco PostgreSQL
  - Cache Redis

**Script:**
```
"A solução é composta por:
- Frontend React com TypeScript para a interface
- Backend FastAPI em Python para processar as queries
- PostgreSQL com mais de 500 mil vendas de 6 meses
- Redis para cache e performance
Tudo rodando via Docker Compose para facilitar o setup"
```

---

### 3. Dashboard Principal (1min - 1.5min)

**O que falar:**
- "Vamos começar pelo dashboard principal"
- "Aqui temos os KPIs principais: faturamento total, total de vendas, ticket médio e total de clientes"

**O que mostrar:**
- Dashboard Overview com os 4 cards de KPI
- Mostre os gráficos:
  - Faturamento por hora
  - Vendas por canal
  - Performance mensal

**Script:**
```
"No dashboard principal, Maria pode ver rapidamente:
- O faturamento total do período
- O número de vendas
- O ticket médio
- O total de clientes

E temos gráficos que mostram:
- Faturamento por hora do dia
- Distribuição de vendas por canal
- Evolução mensal do faturamento

Note que temos badges de anomalias nos KPIs - o sistema detecta automaticamente quando algo está fora do normal"
```

**Ação:**
- Clique nos badges de anomalias se houver
- Mostre como os gráficos são interativos

---

### 4. Report Builder - Explorar Dados (1.5min - 2.5min)

**O que falar:**
- "Agora vamos para a parte mais poderosa: o Report Builder"
- "Maria pode criar visualizações customizadas sem escrever código"

**O que mostrar:**
- Abra "Explorar" no sidebar
- Mostre os filtros disponíveis:
  - Seleção de métricas (checkboxes)
  - Seleção de dimensões
  - Filtros de data, loja, canal
  - Modo de comparação

**Demonstração prática:**
1. **Crie um gráfico simples:**
   - Selecione "Faturamento Total"
   - Dimensão: "Loja"
   - Tipo de gráfico: Bar
   - Clique em "Gerar Relatório"
   - Mostre o gráfico gerado

2. **Adicione mais métricas:**
   - Selecione "Faturamento Total" e "Total de Vendas"
   - Mostre como o gráfico mostra ambas as métricas

3. **Use filtros:**
   - Selecione uma loja específica
   - Mostre como o gráfico se atualiza

4. **Salve um gráfico:**
   - Clique em "Salvar Gráfico"
   - Dê um nome (ex: "Top Lojas por Faturamento")
   - Salve
   - Explique que agora está salvo na Vista Detalhada

**Script:**
```
"O Report Builder permite Maria criar qualquer visualização que ela precisa.

Ela pode:
- Selecionar múltiplas métricas
- Escolher dimensões para agrupar
- Filtrar por loja, canal, período
- Comparar períodos diferentes
- Escolher o tipo de gráfico

E o melhor: pode salvar os gráficos para usar depois!"
```

---

### 5. Vista Detalhada (30s - 1min)

**O que falar:**
- "Vamos ver os gráficos salvos na Vista Detalhada"

**O que mostrar:**
- Abra "Vista Detalhada" no sidebar
- Mostre os gráficos salvos
- Clique em um para visualizar
- Mostre as opções de export (PNG, PDF, CSV)

**Script:**
```
"Aqui estão todos os gráficos que Maria salvou. Ela pode:
- Visualizar qualquer gráfico
- Editar gráficos existentes
- Exportar em vários formatos: PNG, PDF, CSV, JSON
- Deletar gráficos que não precisa mais"
```

---

### 6. Análise de Anomalias (30s - 1min)

**O que falar:**
- "O sistema detecta automaticamente anomalias nos dados"

**O que mostrar:**
- Abra "Anomalias" no sidebar
- Mostre as anomalias detectadas
- Explique os tipos: Queda, Pico, Atípico
- Explique as severidades: Alta, Média, Baixa

**Script:**
```
"O sistema detecta automaticamente quando algo está fora do normal:
- Quedas súbitas de vendas
- Picos inesperados
- Valores atípicos

Cada anomalia mostra:
- O que aconteceu
- Quando aconteceu
- Qual a severidade
- O desvio percentual

Isso ajuda Maria a identificar problemas rapidamente!"
```

---

### 7. Insights Avançados - Parte Principal (2min - 4min)

**O que falar:**
- "Agora vamos para a parte mais avançada: Insights Avançados"
- "Implementamos análises que vão muito além dos requisitos básicos"

**O que mostrar:**

#### 7.1 Análise de Customizações (30s)
- Aba "Customizações"
- Mostre "Top Itens Mais Vendidos"
- Explique: "Aqui vemos quais complementos são mais adicionados aos pedidos"
- Mostre "Produtos Mais Customizados"
- Explique: "Aqui vemos quais produtos recebem mais modificações"

**Script:**
```
"Análise de Customizações mostra:
- Quais itens são mais adicionados aos pedidos
- Quais produtos recebem mais customizações
- Padrões de remoções de itens

Isso ajuda a entender as preferências dos clientes e criar combos baseados em dados reais"
```

#### 7.2 Análise Geoespacial de Delivery (30s)
- Aba "Delivery"
- Mostre "Performance por Bairro"
- Explique: "Vemos tempo médio de entrega e volume por bairro"
- Mostre "Performance de Entrega por Loja"
- Explique: "Taxa de entregas no prazo por loja"

**Script:**
```
"Análise Geoespacial de Delivery permite:
- Identificar bairros com tempo de entrega alto
- Comparar performance entre lojas
- Planejar rotas mais eficientes
- Identificar áreas de expansão"
```

#### 7.3 Market Basket Analysis (30s)
- Aba "Market Basket"
- Mostre "Produtos Frequentemente Comprados Juntos"
- Explique: "Aqui identificamos produtos que aparecem juntos nas vendas"
- Mostre a métrica de confiança

**Script:**
```
"Market Basket Analysis identifica:
- Produtos frequentemente comprados juntos
- Combos naturais que aparecem nas vendas
- Oportunidades de criar promos baseadas em dados

Por exemplo, se hambúrguer e batata frita aparecem juntos 80% das vezes, faz sentido criar um combo!"
```

#### 7.4 Jornada do Cliente (30s)
- Aba "Jornada do Cliente"
- Mostre "Segmentação RFM"
- Explique os segmentos: Champions, At Risk, Lost, etc.
- Mostre "Distribuição de Frequência"

**Script:**
```
"Análise de Jornada do Cliente oferece:
- Segmentação RFM automática (Recency, Frequency, Monetary)
- Identifica clientes em risco
- Calcula Customer Lifetime Value
- Mostra distribuição de frequência de compras

Isso permite criar campanhas de marketing segmentadas e reter clientes importantes"
```

#### 7.5 Previsão de Demanda (30s)
- Aba "Previsões"
- Mostre "Previsão de Demanda"
- Explique: "Usa tendência linear para prever vendas futuras"
- Mostre a linha de previsão no gráfico

**Script:**
```
"Previsão de Demanda usa:
- Regressão linear para identificar tendências
- Média móvel para suavizar variações
- Padrões sazonais (dia da semana, hora)

Isso ajuda a planejar estoque e operações com base em previsões"
```

---

### 8. Arquitetura e Tecnologias (30s - 1min)

**O que falar:**
- "Deixa eu explicar rapidamente a arquitetura"

**O que mostrar:**
- Mostre a estrutura de pastas
- Explique o padrão Strategy usado
- Mencione Materialized Views e Cache

**Script:**
```
"A arquitetura foi pensada para:
- Alta performance (Materialized Views, Cache Redis)
- Modularidade (Strategy Pattern)
- Escalabilidade (suporta milhões de registros)
- Manutenibilidade (código limpo e bem organizado)

Todas as análises seguem o mesmo padrão, facilitando adicionar novas análises no futuro"
```

---

### 9. Conclusão (30s - 1min)

**O que falar:**
- "Para concluir, vou mostrar o que foi entregue"

**O que mostrar:**
- Resumo rápido do que foi implementado
- Mencione que vai além dos requisitos

**Script:**
```
"Entregamos:
- ✅ Solução funcionando (frontend + backend + banco)
- ✅ Documentação completa de decisões arquiteturais
- ✅ Código bem escrito e testável
- ✅ Análises avançadas que vão além dos requisitos básicos

A solução permite Maria:
- Explorar dados livremente
- Criar visualizações customizadas
- Obter insights acionáveis
- Identificar anomalias automaticamente
- Fazer análises profundas de customizações, delivery, clientes e demanda

Tudo isso em menos de 5 minutos para as tarefas principais!

Obrigado pela atenção!"
```

---

## 🎯 Dicas para a Gravação

### Preparação
1. **Teste tudo antes**: Garanta que tudo está funcionando
2. **Prepare dados interessantes**: Se possível, ajuste os dados para mostrar insights relevantes
3. **Feche aplicações desnecessárias**: Para evitar lag
4. **Use um microfone bom**: Áudio é importante
5. **Iluminação adequada**: Se for mostrar seu rosto

### Durante a Gravação
1. **Fale pausadamente**: Não tenha pressa
2. **Use exemplos concretos**: "Maria quer saber quais produtos vendem mais" é melhor que "análise de produtos"
3. **Mostre, não apenas conte**: Ações na tela são mais importantes que palavras
4. **Se errar, continue**: Pode editar depois
5. **Seja natural**: Fale como se estivesse explicando para um colega

### Pós-Produção
1. **Edite pausas longas**: Remova momentos de silêncio
2. **Adicione legendas**: Facilita o entendimento
3. **Ajuste velocidade se necessário**: Mas não muito rápido
4. **Adicione zoom em partes importantes**: Se necessário
5. **Teste o áudio**: Garanta que está claro

---

## 📝 Checklist Antes de Gravar

- [ ] Todos os serviços estão rodando (`docker compose ps`)
- [ ] Frontend carrega sem erros
- [ ] Backend responde corretamente
- [ ] Há dados no banco (verificar se há gráficos)
- [ ] Há gráficos salvos para mostrar na Vista Detalhada
- [ ] Há anomalias detectadas (se possível)
- [ ] Todas as análises avançadas estão funcionando
- [ ] Terminal está limpo e organizado
- [ ] Navegador está em tela cheia
- [ ] Microfone está funcionando
- [ ] Gravação de tela está configurada

---

## 🎬 Ordem Sugerida de Gravação

1. **Grave a introdução primeiro** (pode regravar se necessário)
2. **Grave cada seção separadamente** (facilita edição)
3. **Faça uma gravação completa de teste** (para ver tempo total)
4. **Grave a versão final** (seguindo o roteiro)

---

## ⏱️ Controle de Tempo

- **Mínimo (5 min)**: Foque em Dashboard, Report Builder e Insights Avançados principais
- **Ideal (7-8 min)**: Inclua todas as seções, mas de forma mais rápida
- **Máximo (10 min)**: Inclua tudo com detalhes e explicações de arquitetura

**Ajuste conforme necessário!**

---

**Boa sorte com a gravação! 🎬**

