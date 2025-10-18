import request from "supertest";
import express from "express";
import { json } from "body-parser";
import {
  getAllConversations,
  getConversationById,
  conversationIdValidation,
  statusFilterValidation,
} from "@/controllers/conversationController";
import { validateRequest } from "@/middleware/validation";
import { errorHandler } from "@/utils/errorHandler";
import conversationService from "@/services/conversationService";

// Mock conversationService
jest.mock("@/services/conversationService");

// Create test app
const app = express();
app.use(json());

// Mount routes
app.get(
  "/conversations",
  statusFilterValidation,
  validateRequest,
  getAllConversations
);
app.get(
  "/conversations/:id",
  conversationIdValidation,
  validateRequest,
  getConversationById
);

// Add global error handler - must be after routes
app.use(errorHandler);

describe("Conversation Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /conversations", () => {
    test("should return all conversations without filter", async () => {
      const mockConversations = [
        {
          id: "conv-1",
          candidateId: "candidate-1",
          jobId: "job-1",
          status: "CREATED",
          createdAt: new Date("2024-01-01"),
          updatedAt: new Date("2024-01-01"),
        },
        {
          id: "conv-2",
          candidateId: "candidate-2",
          jobId: "job-2",
          status: "ONGOING",
          createdAt: new Date("2024-01-02"),
          updatedAt: new Date("2024-01-02"),
        },
        {
          id: "conv-3",
          candidateId: "candidate-3",
          jobId: "job-3",
          status: "COMPLETED",
          createdAt: new Date("2024-01-03"),
          updatedAt: new Date("2024-01-03"),
        },
      ];

      (conversationService.findAll as jest.Mock).mockResolvedValue(
        mockConversations
      );

      const response = await request(app).get("/conversations").expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.results).toBe(3);
      expect(response.body.data.conversations).toHaveLength(3);

      // Verify DTO mapping (snake_case)
      expect(response.body.data.conversations[0].candidate_id).toBe("candidate-1");
      expect(response.body.data.conversations[0].job_id).toBe("job-1");
      expect(response.body.data.conversations[0].status).toBe("CREATED");

      // Verify service was called without filter
      expect(conversationService.findAll).toHaveBeenCalledWith(undefined);
    });

    test("should return filtered conversations by status CREATED", async () => {
      const mockConversations = [
        {
          id: "conv-1",
          candidateId: "candidate-1",
          jobId: "job-1",
          status: "CREATED",
          createdAt: new Date("2024-01-01"),
          updatedAt: new Date("2024-01-01"),
        },
      ];

      (conversationService.findAll as jest.Mock).mockResolvedValue(
        mockConversations
      );

      const response = await request(app)
        .get("/conversations?status=CREATED")
        .expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.results).toBe(1);
      expect(response.body.data.conversations).toHaveLength(1);
      expect(response.body.data.conversations[0].status).toBe("CREATED");

      // Verify service was called with status filter
      expect(conversationService.findAll).toHaveBeenCalledWith("CREATED");
    });

    test("should return filtered conversations by status ONGOING", async () => {
      const mockConversations = [
        {
          id: "conv-2",
          candidateId: "candidate-2",
          jobId: "job-2",
          status: "ONGOING",
          createdAt: new Date("2024-01-02"),
          updatedAt: new Date("2024-01-02"),
        },
      ];

      (conversationService.findAll as jest.Mock).mockResolvedValue(
        mockConversations
      );

      const response = await request(app)
        .get("/conversations?status=ONGOING")
        .expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.results).toBe(1);
      expect(response.body.data.conversations[0].status).toBe("ONGOING");

      expect(conversationService.findAll).toHaveBeenCalledWith("ONGOING");
    });

    test("should return filtered conversations by status COMPLETED", async () => {
      const mockConversations = [
        {
          id: "conv-3",
          candidateId: "candidate-3",
          jobId: "job-3",
          status: "COMPLETED",
          createdAt: new Date("2024-01-03"),
          updatedAt: new Date("2024-01-03"),
        },
      ];

      (conversationService.findAll as jest.Mock).mockResolvedValue(
        mockConversations
      );

      const response = await request(app)
        .get("/conversations?status=COMPLETED")
        .expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.results).toBe(1);
      expect(response.body.data.conversations[0].status).toBe("COMPLETED");

      expect(conversationService.findAll).toHaveBeenCalledWith("COMPLETED");
    });

    test("should return empty array when no conversations exist", async () => {
      (conversationService.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app).get("/conversations").expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.results).toBe(0);
      expect(response.body.data.conversations).toEqual([]);
    });

    test("should reject invalid status value", async () => {
      const response = await request(app)
        .get("/conversations?status=INVALID")
        .expect(400);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Validation failed");
      expect(response.body.errors).toBeDefined();

      const statusError = response.body.errors.find(
        (e: any) => e.field === "status"
      );
      expect(statusError).toBeDefined();
      expect(statusError.message).toBe(
        "Status must be one of: CREATED, ONGOING, COMPLETED"
      );

      // Service should not be called
      expect(conversationService.findAll).not.toHaveBeenCalled();
    });

    test("should handle multiple conversations with correct DTO mapping", async () => {
      const mockConversations = [
        {
          id: "conv-1",
          candidateId: "candidate-1",
          jobId: "job-1",
          status: "CREATED",
          createdAt: new Date("2024-01-01T10:00:00Z"),
          updatedAt: new Date("2024-01-01T10:00:00Z"),
        },
        {
          id: "conv-2",
          candidateId: "candidate-2",
          jobId: "job-2",
          status: "ONGOING",
          createdAt: new Date("2024-01-02T11:00:00Z"),
          updatedAt: new Date("2024-01-02T11:00:00Z"),
        },
      ];

      (conversationService.findAll as jest.Mock).mockResolvedValue(
        mockConversations
      );

      const response = await request(app).get("/conversations").expect(200);

      // Verify all conversations have proper DTO structure
      response.body.data.conversations.forEach((conv: any) => {
        expect(conv).toHaveProperty("id");
        expect(conv).toHaveProperty("candidate_id");
        expect(conv).toHaveProperty("job_id");
        expect(conv).toHaveProperty("status");
        expect(conv).toHaveProperty("created_at");
        expect(conv).toHaveProperty("updated_at");

        // Verify no camelCase properties leaked through
        expect(conv).not.toHaveProperty("candidateId");
        expect(conv).not.toHaveProperty("jobId");
        expect(conv).not.toHaveProperty("createdAt");
        expect(conv).not.toHaveProperty("updatedAt");
      });
    });
  });

  describe("GET /conversations/:id", () => {
    test("should return conversation by valid UUID", async () => {
      const mockConversation = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        candidateId: "candidate-1",
        jobId: "job-1",
        status: "CREATED",
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };

      (conversationService.findById as jest.Mock).mockResolvedValue(
        mockConversation
      );

      const response = await request(app)
        .get("/conversations/123e4567-e89b-12d3-a456-426614174000")
        .expect(200);

      expect(response.body.status).toBe("success");
      expect(response.body.data.conversation).toBeDefined();
      expect(response.body.data.conversation.id).toBe(
        "123e4567-e89b-12d3-a456-426614174000"
      );

      // Verify DTO mapping (snake_case)
      expect(response.body.data.conversation.candidate_id).toBe("candidate-1");
      expect(response.body.data.conversation.job_id).toBe("job-1");
      expect(response.body.data.conversation.status).toBe("CREATED");

      // Verify service was called with correct ID
      expect(conversationService.findById).toHaveBeenCalledWith(
        "123e4567-e89b-12d3-a456-426614174000"
      );
    });

    test("should return 404 when conversation not found", async () => {
      (conversationService.findById as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .get("/conversations/123e4567-e89b-12d3-a456-426614174000")
        .expect(404);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Conversation not found");

      expect(conversationService.findById).toHaveBeenCalledWith(
        "123e4567-e89b-12d3-a456-426614174000"
      );
    });

    test("should reject invalid UUID format", async () => {
      const response = await request(app)
        .get("/conversations/invalid-uuid")
        .expect(400);

      expect(response.body.status).toBe("error");
      expect(response.body.message).toBe("Validation failed");
      expect(response.body.errors).toBeDefined();

      const idError = response.body.errors.find((e: any) => e.field === "id");
      expect(idError).toBeDefined();
      expect(idError.message).toBe("Conversation ID must be a valid UUID");

      // Service should not be called
      expect(conversationService.findById).not.toHaveBeenCalled();
    });

    test("should match /conversations/ to list endpoint not detail endpoint", async () => {
      // When accessing /conversations/ (with trailing slash), Express routes to GET /conversations
      (conversationService.findAll as jest.Mock).mockResolvedValue([]);

      const response = await request(app).get("/conversations/").expect(200);

      // Should call findAll, not findById
      expect(conversationService.findAll).toHaveBeenCalled();
      expect(conversationService.findById).not.toHaveBeenCalled();
      expect(response.body.status).toBe("success");
      expect(response.body.data.conversations).toEqual([]);
    });

    test("should handle conversation with all status types", async () => {
      const statuses = ["CREATED", "ONGOING", "COMPLETED"];

      for (const status of statuses) {
        const mockConversation = {
          id: "123e4567-e89b-12d3-a456-426614174000",
          candidateId: "candidate-1",
          jobId: "job-1",
          status: status,
          createdAt: new Date("2024-01-01"),
          updatedAt: new Date("2024-01-01"),
        };

        (conversationService.findById as jest.Mock).mockResolvedValue(
          mockConversation
        );

        const response = await request(app)
          .get("/conversations/123e4567-e89b-12d3-a456-426614174000")
          .expect(200);

        expect(response.body.data.conversation.status).toBe(status);

        jest.clearAllMocks();
      }
    });

    test("should verify DTO structure has no camelCase properties", async () => {
      const mockConversation = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        candidateId: "candidate-1",
        jobId: "job-1",
        status: "CREATED",
        createdAt: new Date("2024-01-01T10:00:00Z"),
        updatedAt: new Date("2024-01-01T10:00:00Z"),
      };

      (conversationService.findById as jest.Mock).mockResolvedValue(
        mockConversation
      );

      const response = await request(app)
        .get("/conversations/123e4567-e89b-12d3-a456-426614174000")
        .expect(200);

      const conversation = response.body.data.conversation;

      // Verify snake_case properties exist
      expect(conversation).toHaveProperty("id");
      expect(conversation).toHaveProperty("candidate_id");
      expect(conversation).toHaveProperty("job_id");
      expect(conversation).toHaveProperty("status");
      expect(conversation).toHaveProperty("created_at");
      expect(conversation).toHaveProperty("updated_at");

      // Verify no camelCase properties leaked through
      expect(conversation).not.toHaveProperty("candidateId");
      expect(conversation).not.toHaveProperty("jobId");
      expect(conversation).not.toHaveProperty("createdAt");
      expect(conversation).not.toHaveProperty("updatedAt");
    });
  });
});
