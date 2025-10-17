import { PrismaClient, Conversation, ConversationStatus } from "@prisma/client";

const prisma = new PrismaClient();

export interface CreateConversationData {
  candidateId: string;
  jobId: string;
}

/**
 * Service for managing conversations
 */
export class ConversationService {
  /**
   * Find all conversations with optional status filter
   */
  async findAll(status?: ConversationStatus): Promise<Conversation[]> {
    const where = status ? { status } : {};

    return await prisma.conversation.findMany({
      where,
      include: {
        // include the candidate for each conversation
        candidate: true,
      },
      // order by createdAt in descending order (newest first)
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  /**
   * Find a conversation by ID with its candidate
   */
  async findById(id: string): Promise<Conversation | null> {
    return await prisma.conversation.findUnique({
      where: { id },
      include: {
        candidate: true,
      },
    });
  }

  /**
   * Check if a conversation already exists for a candidate-job pair
   */
  async existsForCandidateAndJob(
    candidateId: string,
    jobId: string
  ): Promise<boolean> {
    // Query by composite unique key (candidateId + jobId)
    const conversation = await prisma.conversation.findUnique({
      where: {
        candidateId_jobId: {
          // Prisma composite key from @@unique([candidateId, jobId])
          candidateId: candidateId,
          jobId: jobId,
        },
      },
    });

    // if conversation exists return true, otherwise return false
    return conversation !== null;
  }

  /**
   * Create a new conversation with CREATED status
   */
  async createConversation(
    data: CreateConversationData
  ): Promise<Conversation> {
    return await prisma.conversation.create({
      data: {
        candidateId: data.candidateId,
        jobId: data.jobId,
        status: "CREATED",
      },
      // include the candidate for the new conversation while returning the conversation
      include: {
        candidate: true,
      },
    });
  }

  /**
   * Update conversation status
   */
  async updateStatus(
    id: string,
    status: ConversationStatus
  ): Promise<Conversation> {
    return await prisma.conversation.update({
      where: { id },
      data: { status },
      include: {
        candidate: true,
      },
    });
  }

  /**
   * Get conversation statistics
   */
  async getStatistics() {
    const [total, created, ongoing, completed] = await Promise.all([
      prisma.conversation.count(),
      prisma.conversation.count({ where: { status: "CREATED" } }),
      prisma.conversation.count({ where: { status: "ONGOING" } }),
      prisma.conversation.count({ where: { status: "COMPLETED" } }),
    ]);

    return {
      total,
      created,
      ongoing,
      completed,
    };
  }
}

export default new ConversationService();
