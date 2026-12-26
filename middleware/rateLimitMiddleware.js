const createRateLimiter = ({ windowMs, max }) => {
  const requests = new Map();

  const middleware = (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const existing = requests.get(key);
    const entry =
      !existing || now - existing.startedAt >= windowMs
        ? { startedAt: now, count: 0 }
        : existing;

    if (!existing && requests.size >= 10000) {
      requests.delete(requests.keys().next().value);
    }

    entry.count += 1;
    requests.set(key, entry);

    for (const [client, record] of requests) {
      if (now - record.startedAt >= windowMs) requests.delete(client);
    }

    if (entry.count > max) {
      res.set(
        'Retry-After',
        String(Math.ceil((windowMs - (now - entry.startedAt)) / 1000))
      );
      return res.status(429).json({
        message: 'Too many authentication attempts. Please try again later.',
      });
    }

    return next();
  };

  middleware.reset = () => requests.clear();
  return middleware;
};

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
});

module.exports = { authRateLimiter };
