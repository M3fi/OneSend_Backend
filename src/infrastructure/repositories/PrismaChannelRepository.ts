// Prisma Implementation of IChannelRepository
// Adapter that implements the channel repository port

import prisma from '@/src/infrastructure/database/prisma/client'
import type {
  IChannelRepository,
  CreateChannelData,
  UpdateChannelData,
} from '@/src/domain/repositories/IChannelRepository'
import { Channel, type ChannelType, type ChannelConfig } from '@/src/domain/entities/Channel'

export class PrismaChannelRepository implements IChannelRepository {
  private toEntity(data: {
    id: string
    name: string
    label: string
    description: string | null
    enabled: boolean
    config: string | null
    createdAt: Date
    updatedAt: Date
  }): Channel {
    return new Channel({
      id: data.id,
      name: data.name as ChannelType,
      label: data.label,
      description: data.description,
      enabled: data.enabled,
      config: data.config ? (JSON.parse(data.config) as ChannelConfig) : null,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })
  }

  async create(data: CreateChannelData): Promise<Channel> {
    const channel = await prisma.channel.create({
      data: {
        name: data.name,
        label: data.label,
        description: data.description || null,
        enabled: data.enabled ?? true,
        config: data.config ? JSON.stringify(data.config) : null,
      },
    })
    return this.toEntity(channel)
  }

  async findById(id: string): Promise<Channel | null> {
    const channel = await prisma.channel.findUnique({
      where: { id },
    })
    return channel ? this.toEntity(channel) : null
  }

  async findByName(name: ChannelType): Promise<Channel | null> {
    const channel = await prisma.channel.findUnique({
      where: { name },
    })
    return channel ? this.toEntity(channel) : null
  }

  async findAll(): Promise<Channel[]> {
    const channels = await prisma.channel.findMany({
      orderBy: { name: 'asc' },
    })
    return channels.map((c) => this.toEntity(c))
  }

  async findEnabled(): Promise<Channel[]> {
    const channels = await prisma.channel.findMany({
      where: { enabled: true },
      orderBy: { name: 'asc' },
    })
    return channels.map((c) => this.toEntity(c))
  }

  async update(id: string, data: UpdateChannelData): Promise<Channel> {
    const updateData: Record<string, unknown> = {}
    
    if (data.label !== undefined) updateData.label = data.label
    if (data.description !== undefined) updateData.description = data.description
    if (data.enabled !== undefined) updateData.enabled = data.enabled
    if (data.config !== undefined) updateData.config = JSON.stringify(data.config)

    const channel = await prisma.channel.update({
      where: { id },
      data: updateData,
    })
    return this.toEntity(channel)
  }

  async toggle(id: string): Promise<Channel> {
    const channel = await prisma.channel.findUnique({
      where: { id },
    })
    
    if (!channel) {
      throw new Error('Channel not found')
    }

    const updated = await prisma.channel.update({
      where: { id },
      data: { enabled: !channel.enabled },
    })
    return this.toEntity(updated)
  }

  async delete(id: string): Promise<void> {
    await prisma.channel.delete({
      where: { id },
    })
  }

  async exists(name: ChannelType): Promise<boolean> {
    const count = await prisma.channel.count({
      where: { name },
    })
    return count > 0
  }
}
