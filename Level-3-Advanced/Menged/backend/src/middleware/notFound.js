/**
 * 404 Not Found Middleware
 */
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl} - Route not found`,
  });
};

module.exports = notFound;
