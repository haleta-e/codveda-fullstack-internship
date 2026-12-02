require('dotenv').config();
const app = require('./app');
const { pool } = require('./config/db');
const { startCollectionScheduler, stopCollectionScheduler } = require('./services/scheduler');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    const client = await pool.connect();
    console.log('----------------------------------------------------');
    console.log('PostgreSQL connected successfully.');
    console.log(`Database: ${process.env.DB_NAME || 'menged_db'} on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}`);
    client.release();

    startCollectionScheduler();

    app.listen(PORT, () => {
      console.log(`Menged Level 2 API running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
      console.log('----------------------------------------------------');
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL database:', err.message);
    app.listen(PORT, () => {
      console.log(`Menged Level 2 API running on port ${PORT} (Database connection pending)`);
    });
  }
};

startServer();

process.on('SIGINT', async () => {
  console.log('\nShutting down Menged server gracefully...');
  stopCollectionScheduler();
  await pool.end();
  process.exit(0);
});
