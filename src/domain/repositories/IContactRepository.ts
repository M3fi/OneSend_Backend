// Port: IContactRepository
// Interface defining the contract for contact data access

import type { Contact } from '../entities/Contact'

export interface CreateContactData {
  name: string
  email?: string | null
  phone?: string | null
  telegram?: string | null
  notes?: string | null
  tags?: string[]
  userId: string
}

export interface UpdateContactData {
  name?: string
  email?: string | null
  phone?: string | null
  telegram?: string | null
  notes?: string | null
  tags?: string[]
}

export interface ContactFilters {
  userId: string
  search?: string
  tags?: string[]
  hasEmail?: boolean
  hasPhone?: boolean
  hasTelegram?: boolean
}

export interface PaginationOptions {
  page?: number
  limit?: number
  orderBy?: 'name' | 'createdAt' | 'updatedAt'
  order?: 'asc' | 'desc'
}

export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface IContactRepository {
  // Create a new contact
  create(data: CreateContactData): Promise<Contact>

  // Find contact by ID
  findById(id: string): Promise<Contact | null>

  // Find contact by ID ensuring it belongs to user
  findByIdAndUser(id: string, userId: string): Promise<Contact | null>

  // Find all contacts for a user with filters and pagination
  findByUser(
    filters: ContactFilters,
    pagination?: PaginationOptions
  ): Promise<PaginatedResult<Contact>>

  // Find contacts by email
  findByEmail(email: string, userId: string): Promise<Contact[]>

  // Update contact
  update(id: string, data: UpdateContactData): Promise<Contact>

  // Delete contact
  delete(id: string): Promise<void>

  // Count contacts for a user
  countByUser(userId: string): Promise<number>

  // Get all unique tags for a user
  getTagsByUser(userId: string): Promise<string[]>
}
