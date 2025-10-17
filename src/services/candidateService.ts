import { PrismaClient, Candidate } from "@prisma/client";

const prisma = new PrismaClient();

export interface CandidateData {
    id: string;
    phoneNumber: string;
    firstName: string;
    lastName: string;
    emailAddress: string;
}

/**
 * Service for managing candidates
*/
export class CandidateService {
    /**
     * Find a candidate by ID with its conversations
     */
    async findById(id: string): Promise<Candidate | null> {
      return await prisma.candidate.findUnique({
        where: { id },
        include: { conversations: true }
      });
    }
  
    /**
     * Create a new candidate or update existing one
     */
    async upsertCandidate(data: CandidateData): Promise<Candidate> {
      return await prisma.candidate.upsert({
        where: { id: data.id },
        update: {
          phoneNumber: data.phoneNumber,
          firstName: data.firstName,
          lastName: data.lastName,
          emailAddress: data.emailAddress
        },
        create: {
          id: data.id,
          phoneNumber: data.phoneNumber,
          firstName: data.firstName,
          lastName: data.lastName,
          emailAddress: data.emailAddress
        }
      });
    }
  
    /**
     * Check if candidate has any active conversations (CREATED or ONGOING)
     */
    async hasActiveConversations(candidateId: string): Promise<boolean> {
      const activeCount = await prisma.conversation.count({
        where: {
          candidateId,
          status: {
            in: ["CREATED", "ONGOING"]
          }
        }
      });
  
      return activeCount > 0; // if > 0 (has active conversations) return true, otherwise return false
    }
}

export default new CandidateService();
