# MedLens AI — Copiloto de Saúde & Acessibilidade Médica
### Projeto Integrador Microsoft Azure AI Fundamentals (AI-900)

Aplicação web full-stack, modularizada e acessível que integra **Visão Computacional Dupla (Azure AI Vision 4.0 + Document Intelligence + Read v3.2)**, **Voz Neural & Transcrição (Azure AI Speech STT + TTS)** e **Consultório Clínico Inteligente (Azure OpenAI / Gemini / Base Farmacológica + Enciclopédia Médica)** para traduzir receitas médicas, bulas, exames de sangue e embalagens de medicamentos em linguagem simples, visual e auditiva.

---

## Arquitetura Modular do Projeto

```text
MedLensAI/
├── server.js                          # Entry point Express, arquivos estáticos e fallback automático de porta
├── package.json
├── .env                               # Variáveis de ambiente Azure Vision, Speech e LLM opcional
├── src/                               # BACKEND MODULARIZADO (Camadas MVC/Services)
│   ├── config/
│   │   └── env.js                     # Resolução dinâmica e validação de credenciais (.env + headers)
│   ├── data/
│   │   └── medicalKnowledge.js        # Base farmacológica, biomarcadores, interações e orientações clínicas
│   ├── controllers/
│   │   ├── health.controller.js       # Diagnóstico de saúde e status dos serviços Azure
│   │   ├── vision.controller.js       # Controlador de OCR de Documentos e Análise Visual 4.0
│   │   ├── speech.controller.js       # Controlador de Transcrição (STT) e Síntese Neural (TTS SSML)
│   │   └── chat.controller.js         # Controlador do Consultório Clínico (/api/chat)
│   ├── services/
│   │   ├── vision.service.js          # Integração Axios com Azure Vision 4.0, Document Intelligence e Read v3.2
│   │   ├── speech.service.js          # Integração Axios com Azure Speech Fast Transcription e Neural TTS
│   │   └── chat.service.js            # Orquestrador conversacional (Azure OpenAI, Gemini, Motor Clínico & Wikipedia PT)
│   ├── routes/
│   │   ├── index.js                   # Roteador central (/api)
│   │   ├── vision.routes.js           # Rotas /api/vision/*
│   │   ├── speech.routes.js           # Rotas /api/speech/*
│   │   └── chat.routes.js             # Rota /api/chat
│   └── middlewares/
│       ├── upload.js                  # Configuração centralizada do Multer (memória, limite de 25MB)
│       └── errorHandler.js            # Tratamento global padronizado de erros HTTP/Azure
└── public/                            # FRONTEND MODULARIZADO (HTML + CSS + JS)
    ├── index.html                     # Interface semântica e acessível (WCAG AAA)
    ├── css/
    │   ├── variables.css              # Design Tokens, Temas (Escuro, Claro, Alto Contraste AAA) e Escalas
    │   ├── layout.css                 # Grid responsivo, Header Glassmorphism, KPIs e Modais
    │   └── components.css             # Cartões clínicos, Posologia, Player de Voz, Chat e Telemetria
    └── js/
        ├── icons.js                   # Biblioteca de ícones vetoriais SVG profissionais
        ├── state.js                   # Estado reativo global, histórico de conversa e Toasts
        ├── api.js                     # Cliente HTTP de saúde e Inspector de Telemetria AI-900
        ├── accessibility.js           # Temas, escala tipográfica (A/A+/A++), fonte Atkinson Hyperlegible
        ├── speech.js                  # Gravador Web Audio API (WAV PCM 16-bit) e Player Neural TTS
        ├── clinicalParser.js          # Extrator inteligente de receitas/exames brasileiros e Presets
        ├── vision.js                  # Conversor de imagem (.jfif/.webp -> PNG), Câmera e fluxos Vision
        ├── chat.js                    # Consultório por voz e chat contextual conectado ao /api/chat
        └── main.js                    # Inicialização, navegação por abas e eventos de Drag & Drop
```

---

## Como Executar

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor em modo de desenvolvimento:
   ```bash
   npm run dev
   ```
3. Acesse no navegador:
   **[http://localhost:3000](http://localhost:3000)**
