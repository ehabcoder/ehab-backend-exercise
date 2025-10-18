import { ConversationStatus } from "@prisma/client";

// Mock Prisma Client
const mockCandidate = {
  findUnique: jest.fn(),
  upsert: jest.fn(),
};

const mockConversation = {
  count: jest.fn(),
};

jest.mock("@prisma/client", () => {
  return {
    PrismaClient: jest.fn().mockImplementation(() => ({
      candidate: mockCandidate,
      conversation: mockConversation,
    })),
    ConversationStatus: {
      CREATED: "CREATED",
      ONGOING: "ONGOING",
      COMPLETED: "COMPLETED",
    },
  };
});

import candidateService from "@/services/candidateService";

describe("CandidateService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("findById", () => {
    test("should return candidate with conversations by ID", async () => {
      const mockData = {
        id: "candidate-1",
        phoneNumber: "+12025551234",
        firstName: "John",
        lastName: "Doe",
        emailAddress: "john.doe@example.com",
        conversations: [
          {
            id: "conv-1",
            candidateId: "candidate-1",
            jobId: "job-1",
            status: "CREATED",
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      };

      mockCandidate.findUnique.mockResolvedValue(mockData);

      const result = await candidateService.findById("candidate-1");

      expect(mockCandidate.findUnique).toHaveBeenCalledWith({
        where: { id: "candidate-1" },
        include: { conversations: true },
      });
      expect(result).toEqual(mockData);
      expect((result as any)?.conversations).toBeDefined();
      expect((result as any)?.conversations.length).toBe(1);
    });

    test("should return null if candidate not found", async () => {
      mockCandidate.findUnique.mockResolvedValue(null);

      const result = await candidateService.findById("nonexistent");

      expect(mockCandidate.findUnique).toHaveBeenCalledWith({
        where: { id: "nonexistent" },
        include: { conversations: true },
      });
      expect(result).toBeNull();
    });

    test("should include empty conversations array if candidate has no conversations", async () => {
      const mockData = {
        id: "candidate-2",
        phoneNumber: "+12025551234",
        firstName: "Jane",
        lastName: "Smith",
        emailAddress: "jane.smith@example.com",
        conversations: [],
      };

      mockCandidate.findUnique.mockResolvedValue(mockData);

      const result = await candidateService.findById("candidate-2");

      expect(result).toEqual(mockData);
      expect((result as any)?.conversations).toEqual([]);
    });
  });

  describe("upsertCandidate", () => {
    test("should create a new candidate when candidate does not exist", async () => {
      const candidateData = {
        id: "candidate-1",
        phoneNumber: "+12025551234",
        firstName: "John",
        lastName: "Doe",
        emailAddress: "john.doe@example.com",
      };

      const mockResult = {
        ...candidateData,
      };

      mockCandidate.upsert.mockResolvedValue(mockResult);

      const result = await candidateService.upsertCandidate(candidateData);

      expect(mockCandidate.upsert).toHaveBeenCalledWith({
        where: { id: "candidate-1" },
        update: {
          phoneNumber: "+12025551234",
          firstName: "John",
          lastName: "Doe",
          emailAddress: "john.doe@example.com",
        },
        create: {
          id: "candidate-1",
          phoneNumber: "+12025551234",
          firstName: "John",
          lastName: "Doe",
          emailAddress: "john.doe@example.com",
        },
      });
      expect(result).toEqual(mockResult);
    });

    test("should update existing candidate when candidate already exists", async () => {
      const candidateData = {
        id: "candidate-1",
        phoneNumber: "+19995551234",
        firstName: "John",
        lastName: "Updated",
        emailAddress: "john.updated@example.com",
      };

      const mockResult = {
        ...candidateData,
      };

      mockCandidate.upsert.mockResolvedValue(mockResult);

      const result = await candidateService.upsertCandidate(candidateData);

      expect(mockCandidate.upsert).toHaveBeenCalledWith({
        where: { id: "candidate-1" },
        update: {
          phoneNumber: "+19995551234",
          firstName: "John",
          lastName: "Updated",
          emailAddress: "john.updated@example.com",
        },
        create: {
          id: "candidate-1",
          phoneNumber: "+19995551234",
          firstName: "John",
          lastName: "Updated",
          emailAddress: "john.updated@example.com",
        },
      });
      expect(result).toEqual(mockResult);
    });

    test("should handle candidate data with formatted phone number", async () => {
      const candidateData = {
        id: "candidate-3",
        phoneNumber: "+12025551234",
        firstName: "Jane",
        lastName: "Doe",
        emailAddress: "jane@example.com",
      };

      const mockResult = {
        ...candidateData,
      };

      mockCandidate.upsert.mockResolvedValue(mockResult);

      const result = await candidateService.upsertCandidate(candidateData);

      expect(result.phoneNumber).toBe("+12025551234");
    });
  });

  describe("hasActiveConversations", () => {
    test("should return true when candidate has CREATED conversations", async () => {
      mockConversation.count.mockResolvedValue(1);

      const result = await candidateService.hasActiveConversations("candidate-1");

      expect(mockConversation.count).toHaveBeenCalledWith({
        where: {
          candidateId: "candidate-1",
          status: {
            in: ["CREATED", "ONGOING"],
          },
        },
      });
      expect(result).toBe(true);
    });

    test("should return true when candidate has ONGOING conversations", async () => {
      mockConversation.count.mockResolvedValue(2);

      const result = await candidateService.hasActiveConversations("candidate-2");

      expect(mockConversation.count).toHaveBeenCalledWith({
        where: {
          candidateId: "candidate-2",
          status: {
            in: ["CREATED", "ONGOING"],
          },
        },
      });
      expect(result).toBe(true);
    });

    test("should return true when candidate has both CREATED and ONGOING conversations", async () => {
      mockConversation.count.mockResolvedValue(3);

      const result = await candidateService.hasActiveConversations("candidate-3");

      expect(result).toBe(true);
    });

    test("should return false when candidate has no active conversations", async () => {
      mockConversation.count.mockResolvedValue(0);

      const result = await candidateService.hasActiveConversations("candidate-4");

      expect(mockConversation.count).toHaveBeenCalledWith({
        where: {
          candidateId: "candidate-4",
          status: {
            in: ["CREATED", "ONGOING"],
          },
        },
      });
      expect(result).toBe(false);
    });

    test("should return false when candidate only has COMPLETED conversations", async () => {
      mockConversation.count.mockResolvedValue(0);

      const result = await candidateService.hasActiveConversations("candidate-5");

      expect(result).toBe(false);
    });

    test("should check for both CREATED and ONGOING statuses", async () => {
      mockConversation.count.mockResolvedValue(0);

      await candidateService.hasActiveConversations("candidate-6");

      expect(mockConversation.count).toHaveBeenCalledWith({
        where: {
          candidateId: "candidate-6",
          status: {
            in: ["CREATED", "ONGOING"],
          },
        },
      });
    });
  });
});
