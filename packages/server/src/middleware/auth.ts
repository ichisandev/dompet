import { Request, Response, NextFunction } from 'express';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = process.env.AUTH_TOKEN;
  if (!token) return next(); // no token configured = no auth required

  // Allow health check without auth
  if (req.path === '/health') return next();

  const provided = req.headers.authorization?.replace('Bearer ', '') || req.query.token as string;
  if (provided === token) return next();

  res.status(401).json({ error: 'Unauthorized. Set Authorization: Bearer <token> header.' });
}
