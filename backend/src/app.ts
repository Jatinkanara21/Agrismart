import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { authenticateOptional } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adminRouter } from './routes/adminRoutes.js';
import { farmerRouter } from './routes/farmerRoutes.js';
import { mlAndAiRouter } from './routes/mlAndAiRoutes.js';
import { publicRouter } from './routes/publicRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const allowed = env.frontendOrigin.split(',').map((s) => s.trim());
        if (allowed.includes(origin) || env.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '10mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 150,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'RATE_LIMITED', message: 'Too many requests, please wait a moment.' },
  });

  app.use('/api', apiLimiter);
  app.use('/api', authenticateOptional);

  app.use('/api', publicRouter);
  app.use('/api', mlAndAiRouter);
  app.use('/api', farmerRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api', notFoundHandler);

  // Serve built frontend in production if frontend/dist exists
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
