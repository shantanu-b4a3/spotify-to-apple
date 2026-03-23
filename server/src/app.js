import express from 'express';
import cors from 'cors';
import spotifyRoutes from './routes/spotify.js';
import appleMusicRoutes from './routes/appleMusic.js';
import convertRoutes from './routes/convert.js';
import footballRoutes from './routes/football.js';

export function createApp() {
  const app = express();

  // Middleware
  app.use(
    cors({
      // If CLIENT_URL is not set (e.g. Vercel), reflect the request origin.
      origin: process.env.CLIENT_URL || true,
      credentials: true,
    }),
  );
  app.use(express.json());

  // Routes
  app.use('/api/spotify', spotifyRoutes);
  app.use('/api/apple', appleMusicRoutes);
  app.use('/api/convert', convertRoutes);
  app.use('/api/football', footballRoutes);

  // Back-compat / direct calls
  app.use('/football', footballRoutes);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error',
    });
  });

  return app;
}

