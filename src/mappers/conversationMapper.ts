import { Conversation, Candidate } from "@prisma/client";
import { ConversationResponseDto } from "@/dtos/conversationResponse.dto";
import { CandidateResponseDto } from "@/dtos/candidateResponse.dto";

/**
 * Maps a Conversation entity to ConversationResponseDto
 * Converts from camelCase (Prisma) to snake_case (API response)
 */
export function toConversationDto(
  conversation: Conversation
): ConversationResponseDto {
  return {
    id: conversation.id,
    candidate_id: conversation.candidateId,
    job_id: conversation.jobId,
    status: conversation.status,
    created_at: conversation.createdAt,
    updated_at: conversation.updatedAt,
  };
}

/**
 * Maps a Candidate entity to CandidateResponseDto
 * Converts from camelCase (Prisma) to snake_case (API response)
 */
export function toCandidateDto(candidate: Candidate): CandidateResponseDto {
  return {
    id: candidate.id,
    phone_number: candidate.phoneNumber,
    first_name: candidate.firstName,
    last_name: candidate.lastName,
    email_address: candidate.emailAddress,
  };
}

/**
 * Maps an array of Conversation entities to ConversationResponseDto array
 */
export function toConversationDtoArray(
  conversations: Conversation[]
): ConversationResponseDto[] {
  return conversations.map(toConversationDto);
}
