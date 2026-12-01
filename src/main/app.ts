import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from '@infra/http/docs/openapi';
import { errorHandler } from '@infra/http/middlewares/errorHandler';
import { notFound } from '@infra/http/middlewares/notFound';
import { v1Routes } from '@infra/http/routes';
import type { Container } from './container';

export function createApp(container: Container) {
  const { config } = container;
  const app = express();

  if (config.trustProxy) {
    app.set('trust proxy', 1);
  }

  // headers de segurança (CSP, HSTS, X-Content-Type-Options...) e remove o X-Powered-By
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
  app.use(
    '/api/v1',
    container.rateLimiters.global,
    v1Routes({ ...container, authLimiter: container.rateLimiters.auth }),
  );

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
