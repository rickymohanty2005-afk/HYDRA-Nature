import { Request, Response, NextFunction } from 'express';
import zlib from 'zlib';

/**
 * Lightweight zero-dependency gzip compression middleware for JSON API responses > 1KB.
 */
export const jsonCompression = (req: Request, res: Response, next: NextFunction): void => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) {
    return next();
  }

  const originalJson = res.json.bind(res);

  res.json = ((body: unknown) => {
    try {
      const payload = JSON.stringify(body);
      if (!payload || Buffer.byteLength(payload) < 1024 || res.headersSent) {
        return originalJson(body);
      }

      const compressed = zlib.gzipSync(payload, { level: zlib.constants.Z_BEST_SPEED });
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Length', String(compressed.length));
      return res.send(compressed);
    } catch {
      return originalJson(body);
    }
  }) as Response['json'];

  next();
};
