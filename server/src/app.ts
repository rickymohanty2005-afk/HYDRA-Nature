import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { env } from './config/env';
import { disableConsoleInProduction } from './utils/disableConsole';
import { connectDB } from './config/db';
import { ensureAdminUser } from './utils/adminInit';
import { errorHandler, notFoundHandler } from './middleware/error';
import { jsonCompression } from './middleware/compression';
import { migrateLegacyOrderStatuses, startPaymentExpiryJob } from './services/orderLifecycleService';

// Override verbose console methods in production mode (preserves console.error for critical crash reports)
disableConsoleInProduction({ preserveError: true });


// Route imports
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import shiprocketRoutes from './routes/shiprocketRoutes';
import wishlistRoutes from './routes/wishlistRoutes';
import reviewRoutes from './routes/reviewRoutes';
import careerRoutes from './routes/careerRoutes';
import contactRoutes from './routes/contactRoutes';
import couponRoutes from './routes/couponRoutes';
import adminRoutes from './routes/adminRoutes';
import salesPortalRoutes from './routes/salesPortalRoutes';
import financeRoutes from './routes/financeRoutes';

const app: Application = express();

// Behind Render/Vercel proxies: needed for correct req.protocol (https URLs) and rate-limit IPs
app.set('trust proxy', 1);

// Security Headers (configured to allow cross-origin image requests)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration (CLIENT_URL may be a comma-separated list; trailing slashes are ignored)
const allowedOrigins: (string | RegExp)[] = [
  ...env.CLIENT_URL.split(',')
    .concat([
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'https://hydra24n.com',
      'https://www.hydra24n.com',
      'https://hydra-nature.vercel.app',
      'https://hydra-nature-cyan.vercel.app',
    ])
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  // Any Vercel domain for this project (e.g. hydra-nature-cyan.vercel.app, preview deployments)
  /^https:\/\/hydra-nature(-[a-z0-9-]+)?\.vercel\.app$/,
  // Allow any local dev port (e.g. Vite fallback 5174, 5175) outside production
  ...(env.NODE_ENV !== 'production' ? [/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/] : []),
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Rate Limiting (Relaxed in dev, strict in prod)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'production' ? 30 : 200,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/change-password', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/reset-password', authLimiter);

const couponLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'production' ? 30 : 200,
  message: {
    success: false,
    message: 'Too many coupon attempts. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/coupons/validate', couponLimiter);

const resumeUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'production' ? 5 : 50,
  message: {
    success: false,
    message: 'Too many resume uploads from this IP. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/careers/upload-resume', resumeUploadLimiter);

// Gzip compression for JSON API responses > 1KB
app.use('/api', jsonCompression);

// Parsers (preserve rawBody buffer for Razorpay webhook HMAC signature verification)
app.use(
  express.json({
    limit: '10mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Static file uploads directory with cross-origin headers enabled
const uploadsPath = fs.existsSync(path.resolve(__dirname, '../uploads'))
  ? path.resolve(__dirname, '../uploads')
  : path.resolve(process.cwd(), 'uploads');

app.use(
  '/uploads',
  cors({ origin: '*' }),
  express.static(uploadsPath, {
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'HYDRA Skincare API is running',
    health: '/health',
    api: '/api',
  });
});

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    brand: 'HYDRA Skincare',
    timestamp: new Date().toISOString(),
  });
});

// API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/shiprocket', shiprocketRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/careers', careerRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sales-portal', salesPortalRoutes);
app.use('/api/finance', financeRoutes);

// Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
const PORT = parseInt(env.PORT, 10) || 5000;

export const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`===============================================`);
      console.log(`  🌿 HYDRA Skincare API Server running on port ${PORT}`);
      console.log(`  🌿 Environment: ${env.NODE_ENV}`);
      console.log(`  🌿 Client URL: ${env.CLIENT_URL}`);
      console.log(`===============================================`);
    });

    // Run startup maintenance tasks in the background so cold-start health checks succeed immediately
    void (async () => {
      try {
        await ensureAdminUser();
        await migrateLegacyOrderStatuses();
      } catch (bgErr) {
        console.error('Background startup maintenance error:', bgErr);
      }
    })();

    // Delay the first payment expiry sweep so startup isn't slowed down by external Razorpay calls
    const expiryStartTimer = setTimeout(() => {
      startPaymentExpiryJob();
    }, 30_000);
    expiryStartTimer.unref?.();

    const shutdown = (signal: string) => {
      console.log(`Received ${signal}, shutting down gracefully...`);
      server.close(() => {
        process.exit(0);
      });
    };
    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));

    return server;
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
