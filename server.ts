import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireFirebaseAuth } from './server/firebaseAuth.ts';
import { handleWeatherRequest } from './server/weather.ts';
import { handleAnalyzePalmRequest } from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '3mb' }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object') {
      const bodyErr = err as { type?: string; status?: number };
      if (bodyErr.type === 'entity.too.large' || bodyErr.status === 413) {
        res.status(413).json({
          error: 'Image file is too large. Please choose a smaller JPEG, PNG, or WebP photo.',
        });
        return;
      }
      if (bodyErr.type === 'entity.parse.failed' || bodyErr.status === 400) {
        res.status(400).json({
          error: 'Invalid request format.',
        });
        return;
      }
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'NakheelCare' });
  });

  app.get('/api/weather', requireFirebaseAuth, handleWeatherRequest);
  app.post('/api/analyze-palm', requireFirebaseAuth, handleAnalyzePalmRequest);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NakheelCare server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NakheelCare server:', err);
  process.exit(1);
});
