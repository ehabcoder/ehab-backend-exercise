import request from "supertest";
import express from "express";
import { json } from "body-parser";
import { handleJobApplication, webhookValidationRules } from "@/controllers/webhookController";
import { validateRequest } from "@/middleware/validation";
import { errorHandler } from "@/utils/errorHandler";
import candidateService from "@/services/candidateService";
import conversationService from "@/services/conversationService";
import * as phoneValidator from "@/utils/phoneValidator";

// Mock services
jest.mock("@/services/candidateService");
jest.mock("@/services/conversationService");
jest.mock("@/utils/phoneValidator");

// Create test app with error handler
const app = express();
app.use(json());
app.post("/webhook", webhookValidationRules, validateRequest, handleJobApplication);
// Add global error handler - must be after routes
app.use(errorHandler);

describe("Webhook Controller", () => {
  const validPayload = {
    id: "application-123",
    job_id: "job-456",
    candidate_id: "candidate-789",
    candidate: {
      phone_number: "+12025551234",
      first_name: "Jane",
      last_name: "Doe",
      email_address: "jane.doe@example.com",
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mocks
    (phoneValidator.validatePhoneNumber as jest.Mock).mockReturnValue({
      isValid: true,
      formatted: "+12025551234",
      countryCode: "US",
    });

    (candidateService.hasActiveConversations as jest.Mock).mockResolvedValue(false);
    (conversationService.existsForCandidateAndJob as jest.Mock).mockResolvedValue(false);
    (candidateService.upsertCandidate as jest.Mock).mockResolvedValue({
      id: "candidate-789",
      phoneNumber: "+12025551234",
      firstName: "Jane",
      lastName: "Doe",
      emailAddress: "jane.doe@example.com",
    });
    (conversationService.createConversation as jest.Mock).mockResolvedValue({
      id: "conv-123",
      candidateId: "candidate-789",
      jobId: "job-456",
      status: "CREATED",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  describe("POST /webhook", () => {
    test("should create conversation successfully with valid payload", async () => {
      const response = await request(app)
        .post("/webhook")
        .send(validPayload)
        .expect(201);

      expect(response.body.status).toBe("success");
      expect(response.body.message).toBe("Conversation created successfully");
      expect(response.body.data.conversation.status).toBe("CREATED");
      expect(response.body.data.conversation.candidate_id).toBe("candidate-789");
      expect(response.body.data.conversation.job_id).toBe("job-456");
      expect(response.body.data.candidate.id).toBe("candidate-789");

      // Verify phone validation was called with correct number
      expect(phoneValidator.validatePhoneNumber).toHaveBeenCalledWith("+12025551234");

      // Verify active conversation check
      expect(candidateService.hasActiveConversations).toHaveBeenCalledWith("candidate-789");

      // Verify duplicate application check
      expect(conversationService.existsForCandidateAndJob).toHaveBeenCalledWith(
        "candidate-789",
        "job-456"
      );

      // Verify candidate upsert with formatted phone number
      expect(candidateService.upsertCandidate).toHaveBeenCalledWith({
        id: "candidate-789",
        phoneNumber: "+12025551234", // formatted phone number
        firstName: "Jane",
        lastName: "Doe",
        emailAddress: "jane.doe@example.com",
      });

      // Verify conversation creation
      expect(conversationService.createConversation).toHaveBeenCalledWith({
        candidateId: "candidate-789",
        jobId: "job-456",
      });
    });

    test("should reject payload with invalid phone number", async () => {
      (phoneValidator.validatePhoneNumber as jest.Mock).mockReturnValue({
        isValid: false,
        error: "Invalid phone number format. Must include country code (e.g., +1234567890)",
      });

      const response = await request(app)
        .post("/webhook")
        .send(validPayload)
        .expect(400);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Invalid phone number format. Must include country code (e.g., +1234567890)");

      // Should not proceed to check active conversations
      expect(candidateService.hasActiveConversations).not.toHaveBeenCalled();
      expect(conversationService.existsForCandidateAndJob).not.toHaveBeenCalled();
    });

    test("should reject when candidate has active conversation", async () => {
      (candidateService.hasActiveConversations as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .post("/webhook")
        .send(validPayload)
        .expect(409);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Candidate has an active conversation");

      // Verify checks were performed in correct order
      expect(phoneValidator.validatePhoneNumber).toHaveBeenCalled();
      expect(candidateService.hasActiveConversations).toHaveBeenCalledWith("candidate-789");

      // Should not proceed to duplicate check
      expect(conversationService.existsForCandidateAndJob).not.toHaveBeenCalled();
      expect(candidateService.upsertCandidate).not.toHaveBeenCalled();
      expect(conversationService.createConversation).not.toHaveBeenCalled();
    });

    test("should reject duplicate application for same job", async () => {
      (conversationService.existsForCandidateAndJob as jest.Mock).mockResolvedValue(true);

      const response = await request(app)
        .post("/webhook")
        .send(validPayload)
        .expect(409);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Candidate has already applied for this job. Duplicate applications are not allowed.");

      // Verify all checks up to duplicate were performed
      expect(phoneValidator.validatePhoneNumber).toHaveBeenCalled();
      expect(candidateService.hasActiveConversations).toHaveBeenCalledWith("candidate-789");
      expect(conversationService.existsForCandidateAndJob).toHaveBeenCalledWith(
        "candidate-789",
        "job-456"
      );

      // Should not proceed to create candidate/conversation
      expect(candidateService.upsertCandidate).not.toHaveBeenCalled();
      expect(conversationService.createConversation).not.toHaveBeenCalled();
    });

    test("should reject payload missing required fields", async () => {
      const invalidPayload = {
        id: "application-123",
        // Missing job_id, candidate_id, and candidate
      };

      const response = await request(app)
        .post("/webhook")
        .send(invalidPayload)
        .expect(400);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Validation failed");
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors.length).toBeGreaterThan(0);

      // Check that required fields are in the error list
      const errorFields = response.body.errors.map((e: any) => e.field);
      expect(errorFields).toContain("job_id");
      expect(errorFields).toContain("candidate_id");
    });

    test("should reject payload with invalid email", async () => {
      const invalidPayload = {
        ...validPayload,
        candidate: {
          ...validPayload.candidate,
          email_address: "invalid-email",
        },
      };

      const response = await request(app)
        .post("/webhook")
        .send(invalidPayload)
        .expect(400);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Validation failed");
      expect(response.body.errors).toBeDefined();

      // Check email validation error
      const emailError = response.body.errors.find((e: any) => e.field === "candidate.email_address");
      expect(emailError).toBeDefined();
      expect(emailError.message).toBe("Invalid email format");
    });

    test("should handle phone number with spaces and format correctly", async () => {
      const payloadWithFormattedPhone = {
        ...validPayload,
        candidate: {
          ...validPayload.candidate,
          phone_number: "+1 (202) 555-1234",
        },
      };

      (phoneValidator.validatePhoneNumber as jest.Mock).mockReturnValue({
        isValid: true,
        formatted: "+12025551234",
        countryCode: "US",
      });

      const response = await request(app)
        .post("/webhook")
        .send(payloadWithFormattedPhone)
        .expect(201);

      expect(response.body.status).toBe("success");

      // Verify formatted phone number was used for candidate
      expect(candidateService.upsertCandidate).toHaveBeenCalledWith(
        expect.objectContaining({
          phoneNumber: "+12025551234",
        })
      );
    });

    test("should use original phone number if formatting returns null", async () => {
      (phoneValidator.validatePhoneNumber as jest.Mock).mockReturnValue({
        isValid: true,
        formatted: null, // No formatted version
        countryCode: "US",
      });

      const response = await request(app)
        .post("/webhook")
        .send(validPayload)
        .expect(201);

      expect(response.body.status).toBe("success");

      // Verify original phone number was used when formatted is null
      expect(candidateService.upsertCandidate).toHaveBeenCalledWith(
        expect.objectContaining({
          phoneNumber: "+12025551234",
        })
      );
    });

    test("should verify business logic execution order", async () => {
      await request(app)
        .post("/webhook")
        .send(validPayload)
        .expect(201);

      // Verify execution order matches business logic:
      // 1. Phone validation
      expect(phoneValidator.validatePhoneNumber).toHaveBeenCalled();

      // 2. Active conversation check
      expect(candidateService.hasActiveConversations).toHaveBeenCalled();

      // 3. Duplicate application check
      expect(conversationService.existsForCandidateAndJob).toHaveBeenCalled();

      // 4. Candidate upsert
      expect(candidateService.upsertCandidate).toHaveBeenCalled();

      // 5. Conversation creation
      expect(conversationService.createConversation).toHaveBeenCalled();

      // Verify order using call order
      const callOrder = [
        (phoneValidator.validatePhoneNumber as jest.Mock).mock.invocationCallOrder[0],
        (candidateService.hasActiveConversations as jest.Mock).mock.invocationCallOrder[0],
        (conversationService.existsForCandidateAndJob as jest.Mock).mock.invocationCallOrder[0],
        (candidateService.upsertCandidate as jest.Mock).mock.invocationCallOrder[0],
        (conversationService.createConversation as jest.Mock).mock.invocationCallOrder[0],
      ];

      // Each subsequent call should have a higher order number
      for (let i = 1; i < callOrder.length; i++) {
        expect(callOrder[i]).toBeGreaterThan(callOrder[i - 1]);
      }
    });
  });
});

