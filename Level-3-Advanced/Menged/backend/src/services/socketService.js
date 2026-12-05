const { Server } = require('socket.io');
const { verifyToken, COOKIE_NAME } = require('../utils/jwt');

let ioInstance = null;

/**
 * Parses a raw Cookie header string into key-value pairs without external dependencies.
 */
const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
};

/**
 * Initializes Socket.io on the Node HTTP server with JWT authentication.
 * Supports both HTTP-only cookie (`menged_token`) and handshake `auth.token`.
 */
const initSocket = (httpServer, allowedOrigins = ['http://localhost:5173']) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by Socket.io CORS'));
      },
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie);
      const token =
        socket.handshake.auth?.token ||
        cookies[COOKIE_NAME] ||
        null;

      if (!token) {
        return next(new Error('Authentication required for real-time connection'));
      }

      const decoded = verifyToken(token);
      socket.user = {
        id: decoded.id,
        role: decoded.role,
        email: decoded.email,
      };
      return next();
    } catch {
      return next(new Error('Invalid or expired session token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    if (role) {
      socket.join(`role:${role}`);
    }

    socket.emit('connected', {
      userId: id,
      role,
      connectedAt: new Date().toISOString(),
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

/**
 * Emits an event to a specific authenticated user's room.
 */
const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return false;
  ioInstance.to(`user:${userId}`).emit(event, payload);
  return true;
};

/**
 * Emits an event to all connected sockets with a specific role (e.g. 'admin').
 */
const emitToRole = (role, event, payload) => {
  if (!ioInstance || !role) return false;
  ioInstance.to(`role:${role}`).emit(event, payload);
  return true;
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToRole,
};
