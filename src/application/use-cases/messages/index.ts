// Message Use Cases
// Orchestrate messaging operations

import type { IMessageRepository, MessageFilters } from '@/src/domain/repositories/IMessageRepository'
import type { IContactRepository } from '@/src/domain/repositories/IContactRepository'
import type { IChannelRepository } from '@/src/domain/repositories/IChannelRepository'
import type { PaginationOptions } from '@/src/domain/repositories/IContactRepository'
import type { IChannelAdapter } from '@/src/domain/ports'
import type {
  SendMessageDTO,
  MessageResponseDTO,
  MessageListQueryDTO,
  PaginatedMessagesDTO,
  ConversationHistoryQueryDTO,
  ConversationSummaryDTO,
  SendResultDTO,
  BulkSendDTO,
  BulkSendResultDTO,
} from '@/src/application/dtos/message.dto'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import type { Message } from '@/src/domain/entities/Message'
import type { Contact } from '@/src/domain/entities/Contact'
import type { Channel } from '@/src/domain/entities/Channel'

// Helper to transform Message entity to DTO
function toMessageResponse(message: Message, channelName?: string, contactName?: string): MessageResponseDTO {
  return {
    id: message.id,
    content: message.content,
    direction: message.direction,
    status: message.status,
    channelId: message.channelId,
    channelName: channelName || 'unknown',
    contactId: message.contactId,
    contactName: contactName || 'unknown',
    errorMsg: message.errorMsg,
    sentAt: message.sentAt?.toISOString() || null,
    createdAt: message.createdAt.toISOString(),
  }
}

// ==========================================
// SEND MESSAGE USE CASE
// ==========================================
export class SendMessageUseCase {
  constructor(
    private readonly messageRepository: IMessageRepository,
    private readonly contactRepository: IContactRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly channelAdapters: Map<string, IChannelAdapter>
  ) {}

  async execute(dto: SendMessageDTO, userId: string): Promise<SendResultDTO> {
    logger.info('SendMessageUseCase.execute', { userId, contactId: dto.contactId, channelId: dto.channelId })

    const contact = await this.contactRepository.findByIdAndUser(dto.contactId, userId)
    if (!contact) {
      logger.warn('SendMessageUseCase.execute - contacto no encontrado', { contactId: dto.contactId, userId })
      throw new NotFoundError('Contact')
    }

    const channel = await this.channelRepository.findById(dto.channelId)
    if (!channel) {
      logger.warn('SendMessageUseCase.execute - canal no encontrado', { channelId: dto.channelId })
      throw new NotFoundError('Channel')
    }
    if (!channel.enabled) {
      logger.warn('SendMessageUseCase.execute - canal deshabilitado', { channelId: dto.channelId, channel: channel.name })
      throw new ValidationError('Channel is disabled')
    }

    if (!contact.canReceiveVia(channel.name)) {
      logger.warn('SendMessageUseCase.execute - contacto sin canal configurado', { contactId: contact.id, channel: channel.name })
      throw new ValidationError(`Contact does not have ${channel.label} configured`)
    }

    let message = await this.messageRepository.create({
      content: dto.content,
      direction: 'outbound',
      status: 'pending',
      channelId: channel.id,
      contactId: contact.id,
      userId,
    })

    const adapter = this.channelAdapters.get(channel.name)
    if (!adapter) {
      logger.warn('SendMessageUseCase.execute - sin adapter para canal', { channel: channel.name })
      message = await this.messageRepository.updateStatus(
        message.id,
        'failed',
        `No adapter configured for channel: ${channel.name}`
      )
      return {
        message: toMessageResponse(message, channel.label, contact.name),
        success: false,
        error: `No adapter configured for channel: ${channel.name}`,
      }
    }

    message = await this.messageRepository.updateStatus(message.id, 'sending')

    try {
      const result = await adapter.send(contact, dto.content, channel)

      if (result.success) {
        message = await this.messageRepository.update(message.id, {
          status: 'sent',
          sentAt: new Date(),
          metadata: result.externalId ? { externalId: result.externalId } : null,
        })
        logger.info('SendMessageUseCase.execute completed', { messageId: message.id, success: true })
        return {
          message: toMessageResponse(message, channel.label, contact.name),
          success: true,
        }
      } else {
        message = await this.messageRepository.updateStatus(
          message.id,
          'failed',
          result.error || 'Unknown error'
        )
        logger.warn('SendMessageUseCase.execute - envio fallido', { messageId: message.id, error: result.error })
        return {
          message: toMessageResponse(message, channel.label, contact.name),
          success: false,
          error: result.error,
        }
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      logger.error('SendMessageUseCase.execute - error al enviar', { messageId: message.id, error: errorMsg })
      message = await this.messageRepository.updateStatus(message.id, 'failed', errorMsg)
      return {
        message: toMessageResponse(message, channel.label, contact.name),
        success: false,
        error: errorMsg,
      }
    }
  }
}

// ==========================================
// BULK SEND MESSAGE USE CASE
// ==========================================
export class BulkSendUseCase {
  constructor(
    private readonly contactRepository: IContactRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly messageRepository: IMessageRepository,
    private readonly channelAdapters: Map<string, IChannelAdapter>
  ) {}

  async execute(dto: BulkSendDTO, userId: string): Promise<BulkSendResultDTO> {
    logger.info('BulkSendUseCase.execute', { userId, recipients: dto.recipients.length })

    const results: SendResultDTO[] = []

    for (const recipient of dto.recipients) {
      const result = await this.sendToRecipient(recipient.contactId, recipient.channelId, dto.content, userId)
      results.push(result)
    }

    const totalSent = results.filter((r) => r.success).length
    const totalFailed = results.filter((r) => !r.success).length

    logger.info('BulkSendUseCase.execute completed', { totalSent, totalFailed })

    return {
      results,
      totalSent,
      totalFailed,
    }
  }

  private async sendToRecipient(
    contactId: string,
    channelId: string,
    content: string,
    userId: string
  ): Promise<SendResultDTO> {
    try {
      const contact = await this.contactRepository.findByIdAndUser(contactId, userId)
      if (!contact) {
        logger.warn('BulkSendUseCase.sendToRecipient - contacto no encontrado', { contactId })
        return { message: this.failedMessage('', content, 'Contacto no encontrado'), success: false, error: 'Contacto no encontrado' }
      }

      const channel = await this.channelRepository.findById(channelId)
      if (!channel) {
        logger.warn('BulkSendUseCase.sendToRecipient - canal no encontrado', { channelId })
        return { message: this.failedMessage(contact.id, content, 'Canal no encontrado'), success: false, error: 'Canal no encontrado' }
      }
      if (!channel.enabled) {
        logger.warn('BulkSendUseCase.sendToRecipient - canal deshabilitado', { channelId, channel: channel.name })
        return { message: this.failedMessage(contact.id, content, 'Canal deshabilitado'), success: false, error: 'Canal deshabilitado' }
      }

      if (!contact.canReceiveVia(channel.name)) {
        logger.warn('BulkSendUseCase.sendToRecipient - contacto sin canal configurado', { contactId: contact.id, channel: channel.name })
        return { message: this.failedMessage(contact.id, content, `El contacto no tiene ${channel.label} configurado`), success: false, error: `El contacto no tiene ${channel.label} configurado` }
      }

      let message = await this.messageRepository.create({
        content,
        direction: 'outbound',
        status: 'pending',
        channelId: channel.id,
        contactId: contact.id,
        userId,
      })

      const adapter = this.channelAdapters.get(channel.name)
      if (!adapter) {
        logger.warn('BulkSendUseCase.sendToRecipient - sin adapter', { channel: channel.name })
        message = await this.messageRepository.updateStatus(message.id, 'failed', `No hay adapter para el canal: ${channel.name}`)
        return { message: toMessageResponse(message, channel.label, contact.name), success: false, error: `No hay adapter para el canal: ${channel.name}` }
      }

      message = await this.messageRepository.updateStatus(message.id, 'sending')

      const result = await adapter.send(contact, content, channel)

      if (result.success) {
        message = await this.messageRepository.update(message.id, {
          status: 'sent',
          sentAt: new Date(),
          metadata: result.externalId ? { externalId: result.externalId } : null,
        })
        return { message: toMessageResponse(message, channel.label, contact.name), success: true }
      } else {
        message = await this.messageRepository.updateStatus(message.id, 'failed', result.error || 'Error desconocido')
        logger.warn('BulkSendUseCase.sendToRecipient - envio fallido', { messageId: message.id, error: result.error })
        return { message: toMessageResponse(message, channel.label, contact.name), success: false, error: result.error }
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido'
      logger.error('BulkSendUseCase.sendToRecipient - error', { contactId, error: errorMsg })
      return { message: this.failedMessage(contactId, content, errorMsg), success: false, error: errorMsg }
    }
  }

  private failedMessage(contactId: string, content: string, errorMsg: string): MessageResponseDTO {
    return {
      id: '',
      content,
      direction: 'outbound',
      status: 'failed',
      channelId: '',
      channelName: 'Desconocido',
      contactId,
      contactName: 'Desconocido',
      errorMsg,
      sentAt: null,
      createdAt: new Date().toISOString(),
    }
  }
}

// ==========================================
// GET MESSAGES USE CASE
// ==========================================
export class GetMessagesUseCase {
  constructor(
    private readonly messageRepository: IMessageRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly contactRepository: IContactRepository
  ) {}

  async execute(query: MessageListQueryDTO, userId: string): Promise<PaginatedMessagesDTO> {
    logger.info('GetMessagesUseCase.execute', { userId, page: query.page, limit: query.limit })

    const filters: MessageFilters = {
      userId,
      contactId: query.contactId,
      channelId: query.channelId,
      direction: query.direction,
      status: query.status,
      fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
      toDate: query.toDate ? new Date(query.toDate) : undefined,
    }

    const pagination: PaginationOptions = {
      page: query.page ?? 1,
      limit: query.limit ?? 50,
      orderBy: 'createdAt',
      order: 'desc',
    }

    const result = await this.messageRepository.findByFilters(filters, pagination)

    const channels = await this.channelRepository.findAll()
    const channelMap = new Map(channels.map((c) => [c.id, c.label]))

    const contactIds = [...new Set(result.data.map((m) => m.contactId))]
    const contactMap = new Map<string, string>()
    
    for (const contactId of contactIds) {
      const contact = await this.contactRepository.findById(contactId)
      if (contact) {
        contactMap.set(contactId, contact.name)
      }
    }

    return {
      data: result.data.map((m) =>
        toMessageResponse(m, channelMap.get(m.channelId), contactMap.get(m.contactId))
      ),
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    }
  }
}

// ==========================================
// GET MESSAGE BY ID USE CASE
// ==========================================
export class GetMessageByIdUseCase {
  constructor(
    private readonly messageRepository: IMessageRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly contactRepository: IContactRepository
  ) {}

  async execute(messageId: string, userId: string): Promise<MessageResponseDTO> {
    logger.info('GetMessageByIdUseCase.execute', { messageId, userId })

    const message = await this.messageRepository.findByIdAndUser(messageId, userId)
    if (!message) {
      logger.warn('GetMessageByIdUseCase.execute - mensaje no encontrado', { messageId, userId })
      throw new NotFoundError('Message')
    }

    const channel = await this.channelRepository.findById(message.channelId)
    const contact = await this.contactRepository.findById(message.contactId)

    return toMessageResponse(message, channel?.label, contact?.name)
  }
}

// ==========================================
// GET CONVERSATION HISTORY USE CASE
// ==========================================
export class GetConversationHistoryUseCase {
  constructor(
    private readonly messageRepository: IMessageRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly contactRepository: IContactRepository
  ) {}

  async execute(
    contactId: string,
    query: ConversationHistoryQueryDTO,
    userId: string
  ): Promise<PaginatedMessagesDTO> {
    logger.info('GetConversationHistoryUseCase.execute', { contactId, userId })

    const contact = await this.contactRepository.findByIdAndUser(contactId, userId)
    if (!contact) {
      logger.warn('GetConversationHistoryUseCase.execute - contacto no encontrado', { contactId, userId })
      throw new NotFoundError('Contact')
    }

    const pagination: PaginationOptions = {
      page: query.page ?? 1,
      limit: query.limit ?? 50,
      orderBy: 'createdAt',
      order: 'desc',
    }

    const result = await this.messageRepository.getConversation(userId, contactId, pagination)

    const channels = await this.channelRepository.findAll()
    const channelMap = new Map(channels.map((c) => [c.id, c.label]))

    return {
      data: result.data.map((m) =>
        toMessageResponse(m, channelMap.get(m.channelId), contact.name)
      ),
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    }
  }
}

// ==========================================
// GET CONVERSATIONS SUMMARY USE CASE
// ==========================================
export class GetConversationsSummaryUseCase {
  constructor(private readonly messageRepository: IMessageRepository) {}

  async execute(userId: string): Promise<ConversationSummaryDTO[]> {
    logger.info('GetConversationsSummaryUseCase.execute', { userId })

    const summaries = await this.messageRepository.getConversationsSummary(userId)

    return summaries.map((s) => ({
      contactId: s.contactId,
      contactName: s.contactName,
      lastMessage: {
        content: s.lastMessage.content,
        direction: s.lastMessage.direction,
        status: s.lastMessage.status,
        sentAt: s.lastMessage.sentAt?.toISOString() || null,
        createdAt: s.lastMessage.createdAt.toISOString(),
      },
      unreadCount: s.unreadCount,
      totalMessages: s.totalMessages,
    }))
  }
}
