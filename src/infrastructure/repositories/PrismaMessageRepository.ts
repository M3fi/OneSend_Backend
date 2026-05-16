// Prisma Implementation of IMessageRepository
// Adapter that implements the message repository port

import prisma from '@/src/infrastructure/database/prisma/client'
import type {
  IMessageRepository,
  CreateMessageData,
  UpdateMessageData,
  MessageFilters,
  ConversationSummary,
} from '@/src/domain/repositories/IMessageRepository'
import type { PaginationOptions, PaginatedResult } from '@/src/domain/repositories/IContactRepository'
import { Message, type MessageDirection, type MessageStatus, type MessageMetadata } from '@/src/domain/entities/Message'

export class PrismaMessageRepository implements IMessageRepository {
  private toEntity(data: {
    id: string
    content: string
    direction: string
    status: string
    channelId: string
    contactId: string
    userId: string
    metadata: string | null
    errorMsg: string | null
    sentAt: Date | null
    createdAt: Date
    updatedAt: Date
  }): Message {
    return new Message({
      id: data.id,
      content: data.content,
      direction: data.direction as MessageDirection,
      status: data.status as MessageStatus,
      channelId: data.channelId,
      contactId: data.contactId,
      userId: data.userId,
      metadata: data.metadata ? (JSON.parse(data.metadata) as MessageMetadata) : null,
      errorMsg: data.errorMsg,
      sentAt: data.sentAt,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })
  }

  async create(data: CreateMessageData): Promise<Message> {
    const message = await prisma.message.create({
      data: {
        content: data.content,
        direction: data.direction,
        status: data.status || 'pending',
        channelId: data.channelId,
        contactId: data.contactId,
        userId: data.userId,
        metadata: data.metadata ? JSON.stringify(data.metadata) : null,
        sentAt: data.sentAt || null,
      },
    })
    return this.toEntity(message)
  }

  async findById(id: string): Promise<Message | null> {
    const message = await prisma.message.findUnique({
      where: { id },
    })
    return message ? this.toEntity(message) : null
  }

  async findByIdAndUser(id: string, userId: string): Promise<Message | null> {
    const message = await prisma.message.findFirst({
      where: { id, userId },
    })
    return message ? this.toEntity(message) : null
  }

  async findByFilters(
    filters: MessageFilters,
    pagination: PaginationOptions = {}
  ): Promise<PaginatedResult<Message>> {
    const { page = 1, limit = 50, orderBy = 'createdAt', order = 'desc' } = pagination

    const where: Record<string, unknown> = {
      userId: filters.userId,
    }

    if (filters.contactId) where.contactId = filters.contactId
    if (filters.channelId) where.channelId = filters.channelId
    if (filters.direction) where.direction = filters.direction
    
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        where.status = { in: filters.status }
      } else {
        where.status = filters.status
      }
    }

    if (filters.fromDate || filters.toDate) {
      where.createdAt = {}
      if (filters.fromDate) (where.createdAt as Record<string, Date>).gte = filters.fromDate
      if (filters.toDate) (where.createdAt as Record<string, Date>).lte = filters.toDate
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { [orderBy]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where }),
    ])

    return {
      data: messages.map((m) => this.toEntity(m)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async getConversation(
    userId: string,
    contactId: string,
    pagination: PaginationOptions = {}
  ): Promise<PaginatedResult<Message>> {
    const { page = 1, limit = 50, order = 'desc' } = pagination

    const where = { userId, contactId }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: { createdAt: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where }),
    ])

    return {
      data: messages.map((m) => this.toEntity(m)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async getConversationsSummary(userId: string): Promise<ConversationSummary[]> {
    // Get unique contacts with messages
    const contacts = await prisma.contact.findMany({
      where: { userId },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { messages: true },
        },
      },
    })

    const summaries: ConversationSummary[] = []

    for (const contact of contacts) {
      if (contact.messages.length === 0) continue

      const lastMessage = contact.messages[0]
      
      // Count unread (inbound + delivered status)
      const unreadCount = await prisma.message.count({
        where: {
          contactId: contact.id,
          userId,
          direction: 'inbound',
          status: 'delivered',
        },
      })

      summaries.push({
        contactId: contact.id,
        contactName: contact.name,
        lastMessage: this.toEntity(lastMessage),
        unreadCount,
        totalMessages: contact._count.messages,
      })
    }

    // Sort by last message date
    summaries.sort(
      (a, b) => b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime()
    )

    return summaries
  }

  async update(id: string, data: UpdateMessageData): Promise<Message> {
    const updateData: Record<string, unknown> = {}
    
    if (data.status !== undefined) updateData.status = data.status
    if (data.metadata !== undefined) updateData.metadata = JSON.stringify(data.metadata)
    if (data.errorMsg !== undefined) updateData.errorMsg = data.errorMsg
    if (data.sentAt !== undefined) updateData.sentAt = data.sentAt

    const message = await prisma.message.update({
      where: { id },
      data: updateData,
    })
    return this.toEntity(message)
  }

  async delete(id: string): Promise<void> {
    await prisma.message.delete({
      where: { id },
    })
  }

  async countByUser(userId: string): Promise<number> {
    return prisma.message.count({
      where: { userId },
    })
  }

  async countPending(userId: string): Promise<number> {
    return prisma.message.count({
      where: {
        userId,
        status: { in: ['pending', 'sending'] },
      },
    })
  }

  async getRecent(userId: string, limit: number = 10): Promise<Message[]> {
    const messages = await prisma.message.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })
    return messages.map((m) => this.toEntity(m))
  }

  async updateStatus(id: string, status: MessageStatus, errorMsg?: string): Promise<Message> {
    const updateData: Record<string, unknown> = { status }
    
    if (errorMsg !== undefined) {
      updateData.errorMsg = errorMsg
    }
    
    if (status === 'sent') {
      updateData.sentAt = new Date()
    }

    const message = await prisma.message.update({
      where: { id },
      data: updateData,
    })
    return this.toEntity(message)
  }
}
