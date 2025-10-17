import { Request, Response, NextFunction } from "express";

/**
 * Custom error class for application errors
 */
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error response interface
 */
export interface ErrorResponse {
  status: "error";
  message: string;
  errors?: any[];
  stack?: string;
}

/**
 * Global error handling middleware
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // even I'm not using next but, it's Required for Express to recognize this as error handler
  next: NextFunction 
) => {
  let statusCode = 500;
  let message = "Internal Server Error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = err.message;
  } else if (err.name === "UnauthorizedError") {
    statusCode = 401;
    message = "Unauthorized";
  }

  const errorResponse: ErrorResponse = {
    status: "error",
    message
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === "development") {
    errorResponse.stack = err.stack;
  }

  console.error("Error:", {
    message: message,
    stack: err.stack,
    url: req.url,
    method: req.method
  });

  res.status(statusCode).json(errorResponse);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
// BUT, I'm not using this because it'll be more readable to 
// use try-catch in the controller while reviewing the code
/*
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
*/


