require('dotenv').config();
const http = require('http');
const app = require('./app');
const { pool } = require('./config/db');
const { initSocket } = require('./services/socketService');
const { startCollectionScheduler, stopCollectionScheduler } = require('./services/scheduler');

const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const server = http.createServer(app);
initSocket(server, allowedOrigins);

const startServer = async () => {
  try {
    const client = await pool.connect();
    console.log('----------------------------------------------------');
    console.log('PostgreSQL connected successfully.');
    console.log(`Database: ${process.env.DB_NAME || 'menged_db'} on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}`);
    client.release();

    startCollectionScheduler();

    server.listen(PORT, () => {
      console.log(`Menged Level 3 API + Socket.io running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
      console.log('----------------------------------------------------');
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL database:', err.message);
    server.listen(PORT, () => {
      console.log(`Menged Level 3 API running on port ${PORT} (Database connection pending)`);
    });
  }
};

startServer();

process.on('SIGINT', async () => {
  console.log('\nShutting down Menged server gracefully...');
  stopCollectionScheduler();
  server.close();
  await pool.end();
  process.exit(0);
});
