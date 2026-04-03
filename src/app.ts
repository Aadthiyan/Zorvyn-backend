import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { errorHandler } from './middleware/errorHandler';
import { generalLimiter } from './middleware/rateLimiter';
import authRouter from './modules/auth/auth.router';
import usersRouter from './modules/users/users.router';
import recordsRouter from './modules/records/records.router';
import dashboardRouter from './modules/dashboard/dashboard.router';

const app = express();

// ── Core Middleware ────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ── Rate Limiting ─────────────────────────────────────────────────────────────
app.use(generalLimiter);

// ── Swagger / OpenAPI Docs ─────────────────────────────────────────────────────
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Zoovyn Finance Dashboard API',
      version: '1.0.0',
      description: `
## Finance Data Processing & Access Control Backend

A role-based REST API for managing financial records, user accounts, and dashboard analytics.

### Roles & Permissions

| Role    | View Records | Dashboard Analytics | Create/Update/Delete Records | Manage Users |
|---------|:---:|:---:|:---:|:---:|
| VIEWER  | ✅  | ❌  | ❌  | ❌  |
| ANALYST | ✅  | ✅  | ❌  | ❌  |
| ADMIN   | ✅  | ✅  | ✅  | ✅  |

### Demo Credentials (after seeding)
- **Admin**: \`admin@zoovyn.com\` / \`Password@123\`
- **Analyst**: \`analyst@zoovyn.com\` / \`Password@123\`
- **Viewer**: \`viewer@zoovyn.com\` / \`Password@123\`
      `,
      contact: { name: 'Zoovyn Finance API', email: 'admin@zoovyn.com' },
    },
    servers: [{ url: 'http://localhost:3000', description: 'Local Development' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Paste the JWT token from the /api/auth/login response here.',
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Authentication — register, login, profile' },
      { name: 'Users', description: 'User management (Admin only)' },
      { name: 'Records', description: 'Financial records CRUD' },
      { name: 'Dashboard', description: 'Analytics and summary endpoints' },
    ],
  },
  apis: ['./src/modules/**/*.router.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

// ── Health Check ───────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ── API Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/records', recordsRouter);
app.use('/api/dashboard', dashboardRouter);

// ── 404 Handler ────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found. Visit /api/docs for available endpoints.',
  });
});

// ── Global Error Handler ───────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
