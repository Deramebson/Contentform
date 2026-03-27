import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../services/logger';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  // Zod validation errors
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  // Log everything else
  const jobId = (req.body as Record<string, string>)?.jobId;
  logger.error({
    job_id: jobId || null,
    step: `${req.method} ${req.path}`,
    message: err.message,
    metadata: { stack: err.stack },
  });

  const status = (err as { status?: number }).status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}
