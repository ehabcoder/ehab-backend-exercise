import { Request, Response } from "express";
import { body } from "express-validator";
import candidateService from "@/services/candidateService";
import conversationService from "@/services/conversationService";
import { validatePhoneNumber } from "@/utils/phoneValidator";
import { AppError, asyncHandler } from "@/utils/errorHandler";

/**
 * Webhook payload interface matching the expected format
 */
export interface WebhookPayload {
  id: string;
  job_id: string;
  candidate_id: string;
  candidate: {
    phone_number: string;
    first_name: string;
    last_name: string;
    email_address: string;
  };
}

/**
 * Validation rules for webhook payload
 */
export const webhookValidationRules = [
  body("id").notEmpty().withMessage("Application ID is required"),
  body("job_id").notEmpty().withMessage("Job ID is required"),
  body("candidate_id").notEmpty().withMessage("Candidate ID is required"),
  body("candidate.phone_number")
    .notEmpty()
    .withMessage("Candidate phone number is required"),
  body("candidate.first_name")
    .notEmpty()
    .withMessage("Candidate first name is required"),
  body("candidate.last_name")
    .notEmpty()
    .withMessage("Candidate last name is required"),
  body("candidate.email_address")
    .notEmpty()
    .withMessage("Candidate email is required")
    .isEmail()
    .withMessage("Invalid email format"),
];

/**
 * Webhook handler for job application events
 *
 * Business Logic:
 * 1. Validates phone number format
 * 2. Checks for active conversations (CREATED or ONGOING)
 * 3. Prevents duplicate applications (same candidate + job)
 * 4. Creates or updates candidate
 * 5. Creates conversation with CREATED status
 */
export const handleJobApplication = asyncHandler(async (req: Request, res: Response) => {
  const payload: WebhookPayload = req.body;

  // Validate phone number
  const phoneValidation = validatePhoneNumber(payload.candidate.phone_number);
  if (!phoneValidation.isValid) {
    throw new AppError(phoneValidation.error || "Invalid phone number", 400);
  }
  // Check for active conversations
  const hasActiveConversation = await candidateService.hasActiveConversations(
    payload.candidate_id
  );
  if (hasActiveConversation) {
    throw new AppError("Candidate has an active conversation", 409);
  }

  // Check for duplicate application (same candidate + job) even if COMPLETED
  const isDuplicate = await conversationService.existsForCandidateAndJob(
    payload.candidate_id,
    payload.job_id
  );
  if (isDuplicate) {
    throw new AppError(
      "Candidate has already applied for this job. Duplicate applications are not allowed.",
      409
    );
  }

  // Create or update candidate
  const candidate = await candidateService.upsertCandidate({
    id: payload.candidate_id,
    phoneNumber: phoneValidation.formatted || payload.candidate.phone_number,
    firstName: payload.candidate.first_name,
    lastName: payload.candidate.last_name,
    emailAddress: payload.candidate.email_address,
  });

  // Create conversation with CREATED status
  const conversation = await conversationService.createConversation({
    candidateId: payload.candidate_id,
    jobId: payload.job_id,
  });

  res.status(201).json({
    status: "success",
    message: "Conversation created successfully",
    data: {
      conversation: {
        id: conversation.id,
        candidate_id: conversation.candidateId,
        job_id: conversation.jobId,
        status: conversation.status,
        created_at: conversation.createdAt,
        updated_at: conversation.updatedAt,
      },
      candidate: {
        id: candidate.id,
        phone_number: candidate.phoneNumber,
        first_name: candidate.firstName,
        last_name: candidate.lastName,
        email_address: candidate.emailAddress,
      },
    },
  });
});
