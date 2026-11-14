require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');

const routes = require('./src/routes');
const errorHandler = require('./src/middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Servir arquivos estáticos modularizados (public/ e raiz)
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname)));

app.use('/api', routes);

app.use(errorHandler);

const DEFAULT_PORT = Number(process.env.PORT) || 3000;

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`\n✅ Servidor MedLens AI (AI-900 Gateway) rodando em: http://localhost:${port}\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`⚠️ A porta ${port} já estava em uso por outro terminal/processo.`);
      const nextPort = port + 1;
      console.log(`🔄 Tentando iniciar automaticamente na porta ${nextPort}...`);
      startServer(nextPort);
    } else {
      console.error('Erro ao iniciar o servidor:', err);
      process.exit(1);
    }
  });
}

startServer(DEFAULT_PORT);
