import { Request, Response } from "express";
import { param, query } from "express-validator";
import { ConversationStatus } from "@prisma/client";
import conversationService from "@/services/conversationService";
import { AppError, asyncHandler } from "@/utils/errorHandler";

/**
 * Validation rules for conversation ID parameter
 */
export const conversationIdValidation = [
  param("id")
    .notEmpty()
    .withMessage("Conversation ID is required")
    .isUUID()
    .withMessage("Conversation ID must be a valid UUID"),
];

/**
 * Validation rules for status query parameter
 */
export const statusFilterValidation = [
  query("status")
    .optional()
    .isIn(["CREATED", "ONGOING", "COMPLETED"])
    .withMessage("Status must be one of: CREATED, ONGOING, COMPLETED"),
];

/**
 * Get all conversations with optional status filter
 *
 * Query Parameters:
 * - status (optional): Filter by conversation status (CREATED, ONGOING, COMPLETED)
 *
 * Example: GET /api/conversations?status=CREATED
 */
export const getAllConversations = asyncHandler(
  async (req: Request, res: Response) => {
    const status = req.query.status as ConversationStatus | undefined;

    const conversations = await conversationService.findAll(status);

    res.status(200).json({
      status: "success",
      results: conversations.length,
      data: {
        // I loop through conversations to format the response
        // From CamelCase to snake_case, as suggested in the exercise file.
        conversations: conversations.map((conv) => ({
          id: conv.id,
          candidate_id: conv.candidateId,
          job_id: conv.jobId,
          status: conv.status,
          created_at: conv.createdAt,
          updated_at: conv.updatedAt,
          candidate: conv.candidate
            ? {
                id: conv.candidate.id,
                phone_number: conv.candidate.phoneNumber,
                first_name: conv.candidate.firstName,
                last_name: conv.candidate.lastName,
                email_address: conv.candidate.emailAddress,
              }
            : null,
        })),
      },
    });
  }
);

/**
 * Get a single conversation by ID
 *
 * Path Parameters:
 * - id: Conversation UUID
 *
 * Example: GET /api/conversations/123e4567-e89b-12d3-a456-426614174000
 */
export const getConversationById = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const conversation = await conversationService.findById(id);

    if (!conversation) {
      throw new AppError("Conversation not found", 404);
    }

    res.status(200).json({
      status: "success",
      data: {
        conversation: {
          id: conversation.id,
          candidate_id: conversation.candidateId,
          job_id: conversation.jobId,
          status: conversation.status,
          created_at: conversation.createdAt,
          updated_at: conversation.updatedAt,
          candidate: conversation.candidate
            ? {
                id: conversation.candidate.id,
                phone_number: conversation.candidate.phoneNumber,
                first_name: conversation.candidate.firstName,
                last_name: conversation.candidate.lastName,
                email_address: conversation.candidate.emailAddress,
              }
            : null,
        },
      },
    });
  }
);
