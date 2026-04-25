import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

/**
 * Global Express Error Handling Middleware
 * --------------------------------------------------------
 * Handles all synchronous and asynchronous errors
 * across the application and returns a uniform JSON response.
 */
export const errorHandler = (err, req, res, next) => {
    // Capture status code (fallback to 500)
    const statusCode = err.statusCode || 500;

    // Basic error response object
    const errorResponse = {
        success: false,
        status: statusCode,
        message: err.message || 'Internal Server Error',
        timestamp: new Date().toISOString(),
        path: req.originalUrl,
        method: req.method,
    };

    // Include stack trace in development only
    if (env.ENVIRONMENT === 'development') {
        errorResponse.stack = err.stack;
    }

    // Log the error with filename and line number
    logger.error(
        `Error ${statusCode} on ${req.method} ${req.originalUrl}: ${err.message}`
    );

    // Optional: Log additional context for debugging
    if (err.stack && env.ENVIRONMENT === 'development') {
        logger.debug(err.stack);
    }

    // Respond with JSON
    res.status(statusCode).json(errorResponse);
};

/**
 * Catch-all handler for unmatched routes (404)
 * --------------------------------------------------------
 * Should be placed after all valid routes.
 */
export const notFoundHandler = (req, res, next) => {
    const message = `Route ${req.originalUrl} not found`;
    logger.warn(message);
    res.status(404).json({
        success: false,
        status: 404,
        message,
        timestamp: new Date().toISOString(),
    });
};
