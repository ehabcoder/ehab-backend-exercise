import { Request, Response, NextFunction } from "express";
import { AppError } from "@/utils/errorHandler";

/**
 * Token-based authentication middleware
 * Validates Bearer token from Authorization header or webhook secret token
 */
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  const apiSecretKey = process.env.API_SECRET_KEY;

  if (!apiSecretKey) {
    console.error("API_SECRET_KEY not configured in environment variables");
    return next(new AppError("Server configuration error", 500));
  }

  // Check for Authorization header
  if (!authHeader) {
    return next(new AppError("Authorization header required", 401));
  }

  // Extract token from "Bearer <token>" format
  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return next(
      new AppError("Invalid authorization format. Use: Bearer <token>", 401)
    );
  }

  const token = parts[1];

  // Validate token
  if (token !== apiSecretKey) {
    return next(new AppError("Invalid or expired token", 401));
  }

  // Token is valid, proceed
  next();
};

/**
 * Webhook-specific authentication middleware
 * Validates webhook secret token from X-Webhook-Token header
 */
export const authenticateWebhook = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const webhookToken = req.headers["x-webhook-token"];
  const webhookSecretToken = process.env.WEBHOOK_SECRET_TOKEN;

  if (!webhookSecretToken) {
    console.error(
      "WEBHOOK_SECRET_TOKEN not configured in environment variables"
    );
    return next(new AppError("Server configuration error", 500));
  }

  // Check for webhook token header
  if (!webhookToken) {
    return next(new AppError("X-Webhook-Token header required", 401));
  }

  // Validate token
  if (webhookToken !== webhookSecretToken) {
    return next(new AppError("Invalid webhook token", 401));
  }

  // Token is valid, proceed
  next();
};
