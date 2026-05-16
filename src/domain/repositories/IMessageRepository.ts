// Port: IMessageRepository
// Interface defining the contract for message data access

import type { Message, MessageDirection, MessageStatus } from '../entities/Message'
import type { PaginatedResult, PaginationOptions } from './IContactRepository'

export interface CreateMessageData {
  content: string
  direction: MessageDirection
  status?: MessageStatus
  channelId: string
  contactId: string
  userId: string
  metadata?: Record<string, unknown> | null
  sentAt?: Date | null
}

export interface UpdateMessageData {
  status?: MessageStatus
  metadata?: Record<string, unknown> | null
  errorMsg?: string | null
  sentAt?: Date | null
}

export interface MessageFilters {
  userId: string
  contactId?: string
  channelId?: string
  direction?: MessageDirection
  status?: MessageStatus | MessageStatus[]
  fromDate?: Date
  toDate?: Date
}

export interface ConversationSummary {
  contactId: string
  contactName: string
  lastMessage: Message
  unreadCount: number
  totalMessages: number
}

export interface IMessageRepository {
  // Create a new message
  create(data: CreateMessageData): Promise<Message>

  // Find message by ID
  findById(id: string): Promise<Message | null>

  // Find message by ID ensuring it belongs to user
  findByIdAndUser(id: string, userId: string): Promise<Message | null>

  // Find messages with filters and pagination
  findByFilters(
    filters: MessageFilters,
    pagination?: PaginationOptions
  ): Promise<PaginatedResult<Message>>

  // Get message history with a specific contact (conversation)
  getConversation(
    userId: string,
    contactId: string,
    pagination?: PaginationOptions
  ): Promise<PaginatedResult<Message>>

  // Get all conversations summary for a user
  getConversationsSummary(userId: string): Promise<ConversationSummary[]>

  // Update message
  update(id: string, data: UpdateMessageData): Promise<Message>

  // Delete message
  delete(id: string): Promise<void>

  // Count messages for a user
  countByUser(userId: string): Promise<number>

  // Count pending messages
  countPending(userId: string): Promise<number>

  // Get recent messages
  getRecent(userId: string, limit?: number): Promise<Message[]>

  // Update message status
  updateStatus(id: string, status: MessageStatus, errorMsg?: string): Promise<Message>
}
