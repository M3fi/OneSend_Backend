// Auth DTOs with Zod validation
import { z } from 'zod'

export type { TokenPayload } from '@/src/domain/ports'

// Login DTO
export const LoginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
})

export type LoginDTO = z.infer<typeof LoginSchema>

// Register DTO
export const RegisterSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100, 'Nombre demasiado largo'),
})

export type RegisterDTO = z.infer<typeof RegisterSchema>

// Auth Response DTO
export interface AuthResponseDTO {
  user: {
    id: string
    email: string
    name: string
    role: 'user' | 'admin'
  }
  token: string
  expiresAt: string
}

// Current User Response DTO
export interface CurrentUserDTO {
  id: string
  email: string
  name: string
  role: 'user' | 'admin'
  createdAt: string
}