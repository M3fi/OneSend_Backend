// Contact Use Cases
// Orchestrate contact management operations

import type { IContactRepository, ContactFilters, PaginationOptions } from '@/src/domain/repositories/IContactRepository'
import type {
  CreateContactDTO,
  UpdateContactDTO,
  ContactResponseDTO,
  ContactListQueryDTO,
  PaginatedContactsDTO,
} from '@/src/application/dtos/contact.dto'
import { NotFoundError, ForbiddenError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import type { Contact } from '@/src/domain/entities/Contact'

// Helper to transform Contact entity to DTO
function toContactResponse(contact: Contact): ContactResponseDTO {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    telegram: contact.telegram,
    notes: contact.notes,
    tags: contact.tags,
    availableChannels: contact.getAvailableChannels(),
    createdAt: contact.createdAt.toISOString(),
    updatedAt: contact.updatedAt.toISOString(),
  }
}

// ==========================================
// CREATE CONTACT USE CASE
// ==========================================
export class CreateContactUseCase {
  constructor(private readonly contactRepository: IContactRepository) {}

  async execute(dto: CreateContactDTO, userId: string): Promise<ContactResponseDTO> {
    logger.info('CreateContactUseCase.execute', { userId, name: dto.name })

    const contact = await this.contactRepository.create({
      name: dto.name,
      email: dto.email || null,
      phone: dto.phone || null,
      telegram: dto.telegram || null,
      notes: dto.notes || null,
      tags: dto.tags || [],
      userId,
    })

    logger.info('CreateContactUseCase.execute completed', { contactId: contact.id })

    return toContactResponse(contact)
  }
}

// ==========================================
// GET CONTACTS USE CASE
// ==========================================
export class GetContactsUseCase {
  constructor(private readonly contactRepository: IContactRepository) {}

  async execute(query: ContactListQueryDTO, userId: string): Promise<PaginatedContactsDTO> {
    logger.info('GetContactsUseCase.execute', { userId, page: query.page, limit: query.limit })

    const filters: ContactFilters = {
      userId,
      search: query.search,
      tags: query.tags ? query.tags.split(',').map((t) => t.trim()) : undefined,
    }

    const pagination: PaginationOptions = {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      orderBy: query.orderBy ?? 'createdAt',
      order: query.order ?? 'desc',
    }

    const result = await this.contactRepository.findByUser(filters, pagination)

    return {
      data: result.data.map(toContactResponse),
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
// GET CONTACT BY ID USE CASE
// ==========================================
export class GetContactByIdUseCase {
  constructor(private readonly contactRepository: IContactRepository) {}

  async execute(contactId: string, userId: string): Promise<ContactResponseDTO> {
    logger.info('GetContactByIdUseCase.execute', { contactId, userId })

    const contact = await this.contactRepository.findByIdAndUser(contactId, userId)
    
    if (!contact) {
      logger.warn('GetContactByIdUseCase.execute - contacto no encontrado', { contactId, userId })
      throw new NotFoundError('Contact')
    }

    return toContactResponse(contact)
  }
}

// ==========================================
// UPDATE CONTACT USE CASE
// ==========================================
export class UpdateContactUseCase {
  constructor(private readonly contactRepository: IContactRepository) {}

  async execute(
    contactId: string,
    dto: UpdateContactDTO,
    userId: string
  ): Promise<ContactResponseDTO> {
    logger.info('UpdateContactUseCase.execute', { contactId, userId })

    const existingContact = await this.contactRepository.findByIdAndUser(contactId, userId)
    if (!existingContact) {
      logger.warn('UpdateContactUseCase.execute - contacto no encontrado', { contactId, userId })
      throw new NotFoundError('Contact')
    }

    const updatedContact = await this.contactRepository.update(contactId, {
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      telegram: dto.telegram,
      notes: dto.notes,
      tags: dto.tags,
    })

    logger.info('UpdateContactUseCase.execute completed', { contactId })

    return toContactResponse(updatedContact)
  }
}

// ==========================================
// DELETE CONTACT USE CASE
// ==========================================
export class DeleteContactUseCase {
  constructor(private readonly contactRepository: IContactRepository) {}

  async execute(contactId: string, userId: string): Promise<void> {
    logger.info('DeleteContactUseCase.execute', { contactId, userId })

    const contact = await this.contactRepository.findByIdAndUser(contactId, userId)
    if (!contact) {
      logger.warn('DeleteContactUseCase.execute - contacto no encontrado', { contactId, userId })
      throw new NotFoundError('Contact')
    }

    await this.contactRepository.delete(contactId)

    logger.info('DeleteContactUseCase.execute completed', { contactId })
  }
}

// ==========================================
// GET CONTACT TAGS USE CASE
// ==========================================
export class GetContactTagsUseCase {
  constructor(private readonly contactRepository: IContactRepository) {}

  async execute(userId: string): Promise<string[]> {
    logger.info('GetContactTagsUseCase.execute', { userId })
    return this.contactRepository.getTagsByUser(userId)
  }
}
