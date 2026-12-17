import { Request, Response, NextFunction } from 'express';
import zlib from 'zlib';

/**
 * Lightweight zero-dependency async gzip compression middleware for JSON API responses > 1KB.
 * Uses non-blocking zlib.gzip so the Node.js event loop is never stalled under load.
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

      zlib.gzip(payload, { level: zlib.constants.Z_BEST_SPEED }, (err, compressed) => {
        if (err || res.headersSent) {
          if (!res.headersSent) {
            originalJson(body);
          }
          return;
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Length', String(compressed.length));
        res.send(compressed);
      });
      return res;
    } catch {
      return originalJson(body);
    }
  }) as Response['json'];

  next();
};
