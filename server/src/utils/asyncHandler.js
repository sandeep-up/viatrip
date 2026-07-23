/**
 * Wraps an async route handler so unhandled promise rejections flow to
 * Express' error middleware instead of crashing the process.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
