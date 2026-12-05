/**
 * Centralized Error Handling Middleware
 * Translates PostgreSQL, JSON, and application errors into consistent JSON responses.
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  const errors = err.errors || null;

  if (err.code) {
    switch (err.code) {
      case '22P02':
        statusCode = 400;
        message = 'Invalid data format or parameter type provided.';
        break;
      case '23502':
        statusCode = 400;
        message = `Required field missing: ${err.column || 'check your input data'}.`;
        break;
      case '23503':
        statusCode = 400;
        message = 'Referenced record does not exist or cannot be removed while linked.';
        break;
      case '23514':
        statusCode = 400;
        message = 'Input violates database validation constraints.';
        break;
      case '23505':
        statusCode = 409;
        message = 'A record with these unique values already exists.';
        break;
      case 'ECONNREFUSED':
      case 'ENOTFOUND':
        statusCode = 500;
        message = 'Unable to connect to PostgreSQL database. Please verify database server status.';
        break;
      default:
        statusCode = 500;
        message = 'A database error occurred while processing the request.';
        break;
    }
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON payload in request body.';
  }

  const response = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    response.errors = errors;
  }

  if (process.env.NODE_ENV === 'development' && statusCode !== 500) {
    response.debug = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
