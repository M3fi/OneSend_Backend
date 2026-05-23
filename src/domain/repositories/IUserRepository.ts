// Port: IUserRepository
// Interface defining the contract for user data access

import type { User, UserProps } from '../entities/User'

export interface CreateUserData {
  email: string
  password: string
  name: string
  role?: 'user' | 'admin'
}

export interface UpdateUserData {
  email?: string
  password?: string
  name?: string
  role?: 'user' | 'admin'
}

export interface IUserRepository {
  // Create a new user
  create(data: CreateUserData): Promise<User>

  // Find user by ID
  findById(id: string): Promise<User | null>

  // Find user by email
  findByEmail(email: string): Promise<User | null>

  // Update user
  update(id: string, data: UpdateUserData): Promise<User>

  // Delete user
  delete(id: string): Promise<void>

  // Check if email exists
  emailExists(email: string): Promise<boolean>

  // Get all users (admin only)
  findAll(): Promise<User[]>
}
