import rateLimit from 'express-rate-limit';

console.log('--- Rate Limiter Initialization ---');
console.log('Window MS:', process.env.RATE_LIMIT_WINDOW_MS);
console.log('Max Requests:', process.env.RATE_LIMIT_MAX_REQUESTS);

export const rateLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: `Too many requests. Limit is ${process.env.RATE_LIMIT_MAX_REQUESTS || 10} per ${Number(process.env.RATE_LIMIT_WINDOW_MS || 60000) / 1000}s.`,
    retryAfter: 60,
  },
});
