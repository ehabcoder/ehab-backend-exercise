import { ConversationStatus } from "@prisma/client";

// Mock Prisma Client
const mockConversation = {
  findMany: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
};

jest.mock("@prisma/client", () => {
  return {
    PrismaClient: jest.fn().mockImplementation(() => ({
      conversation: mockConversation,
    })),
    ConversationStatus: {
      CREATED: "CREATED",
      ONGOING: "ONGOING",
      COMPLETED: "COMPLETED",
    },
  };
});

import conversationService from "@/services/conversationService";

describe("ConversationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("findAll", () => {
    test("should return all conversations when no status filter provided", async () => {
      const mockConversations = [
        {
          id: "1",
          candidateId: "candidate-1",
          jobId: "job-1",
          status: "CREATED",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "2",
          candidateId: "candidate-2",
          jobId: "job-2",
          status: "ONGOING",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockConversation.findMany.mockResolvedValue(mockConversations);

      const result = await conversationService.findAll();

      expect(mockConversation.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: { createdAt: "desc" },
      });
      expect(result).toEqual(mockConversations);
    });

    test("should filter conversations by status CREATED", async () => {
      mockConversation.findMany.mockResolvedValue([]);

      await conversationService.findAll(ConversationStatus.CREATED);

      expect(mockConversation.findMany).toHaveBeenCalledWith({
        where: { status: ConversationStatus.CREATED },
        orderBy: { createdAt: "desc" },
      });
    });

    test("should filter conversations by status ONGOING", async () => {
      mockConversation.findMany.mockResolvedValue([]);

      await conversationService.findAll(ConversationStatus.ONGOING);

      expect(mockConversation.findMany).toHaveBeenCalledWith({
        where: { status: ConversationStatus.ONGOING },
        orderBy: { createdAt: "desc" },
      });
    });

    test("should filter conversations by status COMPLETED", async () => {
      mockConversation.findMany.mockResolvedValue([]);

      await conversationService.findAll(ConversationStatus.COMPLETED);

      expect(mockConversation.findMany).toHaveBeenCalledWith({
        where: { status: ConversationStatus.COMPLETED },
        orderBy: { createdAt: "desc" },
      });
    });
  });

  describe("findById", () => {
    test("should return conversation by ID", async () => {
      const mockData = {
        id: "1",
        candidateId: "candidate-1",
        jobId: "job-1",
        status: "CREATED",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConversation.findUnique.mockResolvedValue(mockData);

      const result = await conversationService.findById("1");

      expect(mockConversation.findUnique).toHaveBeenCalledWith({
        where: { id: "1" },
      });
      expect(result).toEqual(mockData);
    });

    test("should return null if conversation not found", async () => {
      mockConversation.findUnique.mockResolvedValue(null);

      const result = await conversationService.findById("nonexistent");

      expect(mockConversation.findUnique).toHaveBeenCalledWith({
        where: { id: "nonexistent" },
      });
      expect(result).toBeNull();
    });
  });

  describe("existsForCandidateAndJob", () => {
    test("should return true if conversation exists for candidate-job pair", async () => {
      mockConversation.findUnique.mockResolvedValue({
        id: "1",
        candidateId: "candidate-1",
        jobId: "job-1",
        status: "CREATED",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await conversationService.existsForCandidateAndJob(
        "candidate-1",
        "job-1"
      );

      expect(mockConversation.findUnique).toHaveBeenCalledWith({
        where: {
          candidateId_jobId: {
            candidateId: "candidate-1",
            jobId: "job-1",
          },
        },
      });
      expect(result).toBe(true);
    });

    test("should return false if conversation does not exist for candidate-job pair", async () => {
      mockConversation.findUnique.mockResolvedValue(null);

      const result = await conversationService.existsForCandidateAndJob(
        "candidate-1",
        "job-1"
      );

      expect(mockConversation.findUnique).toHaveBeenCalledWith({
        where: {
          candidateId_jobId: {
            candidateId: "candidate-1",
            jobId: "job-1",
          },
        },
      });
      expect(result).toBe(false);
    });
  });

  describe("createConversation", () => {
    test("should create a new conversation with CREATED status", async () => {
      const mockData = {
        id: "new-id",
        candidateId: "candidate-1",
        jobId: "job-1",
        status: "CREATED",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConversation.create.mockResolvedValue(mockData);

      const result = await conversationService.createConversation({
        candidateId: "candidate-1",
        jobId: "job-1",
      });

      expect(mockConversation.create).toHaveBeenCalledWith({
        data: {
          candidateId: "candidate-1",
          jobId: "job-1",
          status: "CREATED",
        },
      });
      expect(result).toEqual(mockData);
      expect(result.status).toBe("CREATED");
    });

    test("should create conversation with correct data provided", async () => {
      const mockData = {
        id: "another-id",
        candidateId: "candidate-2",
        jobId: "job-2",
        status: "CREATED",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConversation.create.mockResolvedValue(mockData);

      const result = await conversationService.createConversation({
        candidateId: "candidate-2",
        jobId: "job-2",
      });

      expect(result.candidateId).toBe("candidate-2");
      expect(result.jobId).toBe("job-2");
      expect(result.status).toBe("CREATED");
    });
  });

  describe("updateStatus", () => {
    test("should update conversation status from CREATED to ONGOING", async () => {
      const mockData = {
        id: "1",
        candidateId: "candidate-1",
        jobId: "job-1",
        status: "ONGOING",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConversation.update.mockResolvedValue(mockData);

      const result = await conversationService.updateStatus(
        "1",
        ConversationStatus.ONGOING
      );

      expect(mockConversation.update).toHaveBeenCalledWith({
        where: { id: "1" },
        data: { status: ConversationStatus.ONGOING },
      });
      expect(result).toEqual(mockData);
      expect(result.status).toBe("ONGOING");
    });

    test("should update conversation status from ONGOING to COMPLETED", async () => {
      const mockData = {
        id: "2",
        candidateId: "candidate-2",
        jobId: "job-2",
        status: "COMPLETED",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConversation.update.mockResolvedValue(mockData);

      const result = await conversationService.updateStatus(
        "2",
        ConversationStatus.COMPLETED
      );

      expect(mockConversation.update).toHaveBeenCalledWith({
        where: { id: "2" },
        data: { status: ConversationStatus.COMPLETED },
      });
      expect(result.status).toBe("COMPLETED");
    });
  });
});
