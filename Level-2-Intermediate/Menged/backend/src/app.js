const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const savedRoutes = require('./routes/savedRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const requestRoutes = require('./routes/requestRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security & request parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'UP',
    service: 'Menged Level 2 REST API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Root API summary
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Menged (መንገድ) Level 2 REST API',
    version: '2.0.0',
    endpoints: {
      health: 'GET /api/health',
      auth: '/api/auth',
      users: '/api/users',
      categories: '/api/categories',
      opportunities: '/api/opportunities',
      submissions: '/api/submissions',
      savedOpportunities: '/api/saved-opportunities',
      applications: '/api/applications',
      requests: '/api/requests',
      admin: '/api/admin',
    },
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

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
