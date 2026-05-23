// Message DTOs with Zod validation
import { z } from 'zod'

// Send Message DTO
export const SendMessageSchema = z.object({
  content: z.string().min(1, 'El contenido del mensaje es requerido').max(5000, 'Mensaje demasiado largo'),
  channelId: z.string().min(1, 'El ID del canal es requerido'),
  contactId: z.string().min(1, 'El ID del contacto es requerido'),
})

export type SendMessageDTO = z.infer<typeof SendMessageSchema>

// Message Response DTO
export interface MessageResponseDTO {
  id: string
  content: string
  direction: 'inbound' | 'outbound'
  status: 'pending' | 'sending' | 'sent' | 'delivered' | 'failed' | 'read'
  channelId: string
  channelName: string
  contactId: string
  contactName: string
  errorMsg: string | null
  sentAt: string | null
  createdAt: string
}

// Message List Query DTO
export const MessageListQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  contactId: z.string().optional(),
  channelId: z.string().optional(),
  direction: z.enum(['inbound', 'outbound']).optional(),
  status: z.enum(['pending', 'sending', 'sent', 'delivered', 'failed', 'read']).optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
})

export type MessageListQueryDTO = z.output<typeof MessageListQuerySchema>

// Paginated Messages Response
export interface PaginatedMessagesDTO {
  data: MessageResponseDTO[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Conversation History Query DTO
export const ConversationHistoryQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
})

export type ConversationHistoryQueryDTO = z.output<typeof ConversationHistoryQuerySchema>

// Conversation Summary DTO
export interface ConversationSummaryDTO {
  contactId: string
  contactName: string
  lastMessage: {
    content: string
    direction: 'inbound' | 'outbound'
    status: string
    sentAt: string | null
    createdAt: string
  }
  unreadCount: number
  totalMessages: number
}

// Send Result DTO
export interface SendResultDTO {
  message: MessageResponseDTO
  success: boolean
  error?: string
}

// Bulk Send Schema
export const BulkSendRecipientSchema = z.object({
  contactId: z.string().min(1, 'El ID del contacto es requerido'),
  channelId: z.string().min(1, 'El ID del canal es requerido'),
})

export const BulkSendSchema = z.object({
  content: z.string().min(1, 'El contenido del mensaje es requerido').max(5000, 'Mensaje demasiado largo'),
  recipients: z.array(BulkSendRecipientSchema).min(1, 'Debes seleccionar al menos un contacto').max(100, 'Máximo 100 contactos'),
})

export type BulkSendDTO = z.infer<typeof BulkSendSchema>

// Bulk Send Result DTO
export interface BulkSendResultDTO {
  results: SendResultDTO[]
  totalSent: number
  totalFailed: number
}
