function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Erro interno no servidor',
  });
}

module.exports = errorHandler;
