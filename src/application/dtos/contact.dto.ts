// Contact DTOs with Zod validation
import { z } from 'zod'

// Create Contact DTO
export const CreateContactSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido').max(100, 'Nombre demasiado largo'),
  email: z.string().email('Correo inválido').optional().nullable(),
  phone: z.string().max(20, 'Teléfono demasiado largo').optional().nullable(),
  telegram: z.string().max(100, 'Telegram demasiado largo').optional().nullable(),
  notes: z.string().max(1000, 'Notas demasiado largas').optional().nullable(),
  tags: z.array(z.string()).default([]),
})

export type CreateContactDTO = z.output<typeof CreateContactSchema>

// Update Contact DTO
export const UpdateContactSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido').max(100, 'Nombre demasiado largo').optional(),
  email: z.string().email('Correo inválido').optional().nullable(),
  phone: z.string().max(20, 'Teléfono demasiado largo').optional().nullable(),
  telegram: z.string().max(100, 'Telegram demasiado largo').optional().nullable(),
  notes: z.string().max(1000, 'Notas demasiado largas').optional().nullable(),
  tags: z.array(z.string()).optional(),
})

export type UpdateContactDTO = z.infer<typeof UpdateContactSchema>

// Contact Response DTO
export interface ContactResponseDTO {
  id: string
  name: string
  email: string | null
  phone: string | null
  telegram: string | null
  notes: string | null
  tags: string[]
  availableChannels: string[]
  createdAt: string
  updatedAt: string
}

// Contact List Query DTO
export const ContactListQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  tags: z.string().optional(),
  orderBy: z.enum(['name', 'createdAt', 'updatedAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
})

export type ContactListQueryDTO = z.output<typeof ContactListQuerySchema>

// Paginated Contacts Response
export interface PaginatedContactsDTO {
  data: ContactResponseDTO[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}
