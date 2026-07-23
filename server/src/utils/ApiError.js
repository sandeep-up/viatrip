/**
 * Typed error thrown by controllers and services. The global error handler
 * inspects `statusCode` and `details` to shape the response.
 */
export default class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(msg = "Bad request", details)     { return new ApiError(400, msg, details); }
  static unauthorized(msg = "Unauthorized")           { return new ApiError(401, msg); }
  static forbidden(msg = "Forbidden")                 { return new ApiError(403, msg); }
  static notFound(msg = "Resource not found")         { return new ApiError(404, msg); }
  static conflict(msg = "Conflict")                   { return new ApiError(409, msg); }
  static tooMany(msg = "Too many requests")           { return new ApiError(429, msg); }
  static internal(msg = "Internal server error")      { return new ApiError(500, msg); }
}
