// Prisma Implementation of IContactRepository
// Adapter that implements the contact repository port

import prisma from '@/src/infrastructure/database/prisma/client'
import type {
  IContactRepository,
  CreateContactData,
  UpdateContactData,
  ContactFilters,
  PaginationOptions,
  PaginatedResult,
} from '@/src/domain/repositories/IContactRepository'
import { Contact } from '@/src/domain/entities/Contact'

export class PrismaContactRepository implements IContactRepository {
  private toEntity(data: {
    id: string
    name: string
    email: string | null
    phone: string | null
    telegram: string | null
    notes: string | null
    tags: string | null
    userId: string
    createdAt: Date
    updatedAt: Date
  }): Contact {
    return new Contact({
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      telegram: data.telegram,
      notes: data.notes,
      tags: data.tags ? JSON.parse(data.tags) : [],
      userId: data.userId,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })
  }

  async create(data: CreateContactData): Promise<Contact> {
    const contact = await prisma.contact.create({
      data: {
        name: data.name,
        email: data.email || null,
        phone: data.phone || null,
        telegram: data.telegram || null,
        notes: data.notes || null,
        tags: JSON.stringify(data.tags || []),
        userId: data.userId,
      },
    })
    return this.toEntity(contact)
  }

  async findById(id: string): Promise<Contact | null> {
    const contact = await prisma.contact.findUnique({
      where: { id },
    })
    return contact ? this.toEntity(contact) : null
  }

  async findByIdAndUser(id: string, userId: string): Promise<Contact | null> {
    const contact = await prisma.contact.findFirst({
      where: { id, userId },
    })
    return contact ? this.toEntity(contact) : null
  }

  async findByUser(
    filters: ContactFilters,
    pagination: PaginationOptions = {}
  ): Promise<PaginatedResult<Contact>> {
    const { page = 1, limit = 20, orderBy = 'createdAt', order = 'desc' } = pagination

    const where: Record<string, unknown> = {
      userId: filters.userId,
    }

    // Search filter
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { email: { contains: filters.search } },
        { phone: { contains: filters.search } },
        { telegram: { contains: filters.search } },
      ]
    }

    // Tags filter (search in JSON string)
    if (filters.tags && filters.tags.length > 0) {
      where.AND = filters.tags.map((tag) => ({
        tags: { contains: tag },
      }))
    }

    // Channel availability filters
    if (filters.hasEmail) {
      where.email = { not: null }
    }
    if (filters.hasPhone) {
      where.phone = { not: null }
    }
    if (filters.hasTelegram) {
      where.telegram = { not: null }
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        orderBy: { [orderBy]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.contact.count({ where }),
    ])

    return {
      data: contacts.map((c) => this.toEntity(c)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async findByEmail(email: string, userId: string): Promise<Contact[]> {
    const contacts = await prisma.contact.findMany({
      where: { email, userId },
    })
    return contacts.map((c) => this.toEntity(c))
  }

  async update(id: string, data: UpdateContactData): Promise<Contact> {
    const updateData: Record<string, unknown> = {}
    
    if (data.name !== undefined) updateData.name = data.name
    if (data.email !== undefined) updateData.email = data.email
    if (data.phone !== undefined) updateData.phone = data.phone
    if (data.telegram !== undefined) updateData.telegram = data.telegram
    if (data.notes !== undefined) updateData.notes = data.notes
    if (data.tags !== undefined) updateData.tags = JSON.stringify(data.tags)

    const contact = await prisma.contact.update({
      where: { id },
      data: updateData,
    })
    return this.toEntity(contact)
  }

  async delete(id: string): Promise<void> {
    await prisma.contact.delete({
      where: { id },
    })
  }

  async countByUser(userId: string): Promise<number> {
    return prisma.contact.count({
      where: { userId },
    })
  }

  async getTagsByUser(userId: string): Promise<string[]> {
    const contacts = await prisma.contact.findMany({
      where: { userId },
      select: { tags: true },
    })

    const allTags = new Set<string>()
    for (const contact of contacts) {
      if (contact.tags) {
        const tags = JSON.parse(contact.tags) as string[]
        tags.forEach((tag) => allTags.add(tag))
      }
    }

    return Array.from(allTags).sort()
  }
}
