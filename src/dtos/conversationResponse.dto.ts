import { ConversationStatus } from "@prisma/client";

/**
 * DTO for conversation response
 */
export interface ConversationResponseDto {
  id: string;
  candidate_id: string;
  job_id: string;
  status: ConversationStatus;
  created_at: Date;
  updated_at: Date;
}
