function notFound(_req, res) {
  return res.status(404).json({
    message: 'Route not found.',
  });
}

function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  console.error('Unhandled request error:', error.message);

  const status = Number(error.statusCode || error.status);
  const isClientError = status >= 400 && status < 500;

  return res.status(isClientError ? status : 500).json({
    message: isClientError ? 'Invalid request.' : 'An unexpected server error occurred.',
  });
}

module.exports = { notFound, errorHandler };
