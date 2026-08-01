# ai900-proxy-gateway

Backend gateway para facilitar o consumo dos recursos de IA da Microsoft (Azure AI Vision, Azure AI Speech) utilizados na trilha **AI-900** (Microsoft Azure AI Fundamentals).

## Como funciona

Cada aluno cria seu próprio recurso no Azure Portal (Vision e/ou Speech) e roda uma instância local deste backend apontando para o seu endpoint e API key. O serviço expõe rotas REST simples que repassam as chamadas para os endpoints REST do Azure usando `axios` puro — sem SDKs oficiais — para que o funcionamento das requisições HTTP fique visível e didático.

## Configuração

1. Clone o repositório
2. `npm install`
3. Copie `.env.example` para `.env` e preencha com o endpoint e a key do(s) recurso(s) criado(s) no Azure Portal
4. `npm run dev` (ou `npm start`)

## Estrutura

```
src/
  config/     -> carregamento das variáveis de ambiente
  routes/     -> rotas Express (/api/vision, /api/speech)
  services/   -> chamadas HTTP (axios) para as APIs REST do Azure
  middlewares/
app.js         -> configuração do Express
server.js      -> ponto de entrada
```

## Status

Estrutura inicial. Endpoints de Vision e Speech serão adicionados incrementalmente.
