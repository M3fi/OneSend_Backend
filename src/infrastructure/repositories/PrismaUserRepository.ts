// Prisma Implementation of IUserRepository
// Adapter that implements the user repository port

import prisma from '@/src/infrastructure/database/prisma/client'
import type { IUserRepository, CreateUserData, UpdateUserData } from '@/src/domain/repositories/IUserRepository'
import { User } from '@/src/domain/entities/User'

export class PrismaUserRepository implements IUserRepository {
  private toEntity(data: {
    id: string
    email: string
    password: string
    name: string
    role: string
    createdAt: Date
    updatedAt: Date
  }): User {
    return new User({
      id: data.id,
      email: data.email,
      password: data.password,
      name: data.name,
      role: data.role as 'user' | 'admin',
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })
  }

  async create(data: CreateUserData): Promise<User> {
    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: data.password,
        name: data.name,
        role: data.role || 'user',
      },
    })
    return this.toEntity(user)
  }

  async findById(id: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { id },
    })
    return user ? this.toEntity(user) : null
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    return user ? this.toEntity(user) : null
  }

  async update(id: string, data: UpdateUserData): Promise<User> {
    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(data.email && { email: data.email.toLowerCase() }),
        ...(data.password && { password: data.password }),
        ...(data.name && { name: data.name }),
        ...(data.role && { role: data.role }),
      },
    })
    return this.toEntity(user)
  }

  async delete(id: string): Promise<void> {
    await prisma.user.delete({
      where: { id },
    })
  }

  async emailExists(email: string): Promise<boolean> {
    const count = await prisma.user.count({
      where: { email: email.toLowerCase() },
    })
    return count > 0
  }

  async findAll(): Promise<User[]> {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return users.map((u) => this.toEntity(u))
  }
}
