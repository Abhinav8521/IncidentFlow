export class AppError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.details = details;
  }
}

export function fail(status, message, details = null) {
  throw new AppError(status, message, details);
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err, req, res, _next) {
  // Handle invalid JSON payloads sent with Content-Type: application/json
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ message: 'Invalid JSON request body' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request payload is too large' });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0];
    const message =
      duplicateField === 'email'
        ? 'An account with this email already exists'
        : 'Duplicate record already exists';
    return res.status(409).json({ message });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      message: messages[0] || 'Validation failed',
      details: messages,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier format' });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  const payload = {
    message: status >= 500 ? 'Internal server error' : err.message,
  };
  if (err.details && status < 500) {
    payload.details = err.details;
  }

  return res.status(status).json(payload);
}
