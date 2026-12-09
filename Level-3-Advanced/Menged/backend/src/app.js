const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const savedRoutes = require('./routes/savedRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const requestRoutes = require('./routes/requestRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const documentRoutes = require('./routes/documentRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust reverse proxy headers in cloud deployments (Render, Railway, Nginx)
app.set('trust proxy', 1);

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Security & request parsing middleware
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check (verifies both Express and PostgreSQL connectivity)
app.get('/api/health', async (req, res) => {
  let dbStatus = 'connected';
  try {
    await db.query('SELECT 1;');
  } catch {
    dbStatus = 'disconnected';
  }

  res.status(dbStatus === 'connected' ? 200 : 503).json({
    success: dbStatus === 'connected',
    status: dbStatus === 'connected' ? 'UP' : 'DEGRADED',
    database: dbStatus,
    service: 'Menged Level 2 REST API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Mount API route modules
app.use('/api/auth', authRoutes);
app.use('/api/users', profileRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/saved-opportunities', savedRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/documents', documentRoutes);

// Optional single-host production mode: serve built React bundle from ../frontend/dist
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (process.env.SERVE_FRONTEND === 'true' && fs.existsSync(path.join(frontendDist, 'index.html'))) {
  app.use(express.static(frontendDist));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Welcome to Menged (መንገድ) Level 2 REST API',
      version: '2.0.0',
      health: '/api/health',
    });
  });
}

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
