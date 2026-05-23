// Port: IChannelRepository
// Interface defining the contract for channel data access

import type { Channel, ChannelType, ChannelConfig } from '../entities/Channel'

export interface CreateChannelData {
  name: ChannelType
  label: string
  description?: string | null
  enabled?: boolean
  config?: ChannelConfig | null
}

export interface UpdateChannelData {
  label?: string
  description?: string | null
  enabled?: boolean
  config?: ChannelConfig | null
}

export interface IChannelRepository {
  // Create a new channel
  create(data: CreateChannelData): Promise<Channel>

  // Find channel by ID
  findById(id: string): Promise<Channel | null>

  // Find channel by name
  findByName(name: ChannelType): Promise<Channel | null>

  // Find all channels
  findAll(): Promise<Channel[]>

  // Find enabled channels
  findEnabled(): Promise<Channel[]>

  // Update channel
  update(id: string, data: UpdateChannelData): Promise<Channel>

  // Toggle channel enabled status
  toggle(id: string): Promise<Channel>

  // Delete channel
  delete(id: string): Promise<void>

  // Check if channel exists
  exists(name: ChannelType): Promise<boolean>
}
