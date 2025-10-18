import { Router } from "express";
import { helloWorldController } from "@/controllers/helloWorldController";
import {
  handleJobApplication,
  webhookValidationRules,
} from "@/controllers/webhookController";
import {
  getAllConversations,
  getConversationById,
  conversationIdValidation,
  statusFilterValidation,
} from "@/controllers/conversationController";
import { authenticate, authenticateWebhook } from "@/middleware/auth";
import { validateRequest } from "@/middleware/validation";

const router = Router();

// Health check endpoint (it was provided in the initial code)
router.get("/hello", helloWorldController);

// Webhook endpoint for job application events
// Requires webhook-specific authentication
router.post(
  "/webhook/job-application",
  authenticateWebhook,
  webhookValidationRules,
  validateRequest,
  handleJobApplication
);

/*
  Conversation API endpoints
  All require standard API authentication
*/

// Get all conversations with optional status filter
router.get(
  "/conversations",
  authenticate,
  statusFilterValidation,
  validateRequest,
  getAllConversations
);

// Get single conversation by ID
router.get(
  "/conversations/:id",
  authenticate,
  conversationIdValidation,
  validateRequest,
  getConversationById
);

export default router;
