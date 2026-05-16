// Channel Use Cases
// Orchestrate channel management operations

import type { IChannelRepository } from '@/src/domain/repositories/IChannelRepository'
import type { ChannelResponseDTO, ChannelsListDTO } from '@/src/application/dtos/channel.dto'
import { NotFoundError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import { isChannelConfigured } from '@/src/shared/config/env'
import type { Channel, ChannelType } from '@/src/domain/entities/Channel'

// Helper to transform Channel entity to DTO
function toChannelResponse(channel: Channel): ChannelResponseDTO {
  return {
    id: channel.id,
    name: channel.name,
    label: channel.label,
    description: channel.description,
    enabled: channel.enabled,
    isConfigured: isChannelConfigured(channel.name as 'email' | 'telegram' | 'sms'),
    requiredConfig: channel.getRequiredConfig(),
  }
}

// ==========================================
// GET CHANNELS USE CASE
// ==========================================
export class GetChannelsUseCase {
  constructor(private readonly channelRepository: IChannelRepository) {}

  async execute(): Promise<ChannelsListDTO> {
    logger.info('GetChannelsUseCase.execute')

    const channels = await this.channelRepository.findAll()

    const enabledCount = channels.filter((c) => c.enabled).length

    return {
      channels: channels.map(toChannelResponse),
      total: channels.length,
      enabledCount,
    }
  }
}

// ==========================================
// GET CHANNEL BY ID USE CASE
// ==========================================
export class GetChannelByIdUseCase {
  constructor(private readonly channelRepository: IChannelRepository) {}

  async execute(channelId: string): Promise<ChannelResponseDTO> {
    logger.info('GetChannelByIdUseCase.execute', { channelId })

    const channel = await this.channelRepository.findById(channelId)
    if (!channel) {
      logger.warn('GetChannelByIdUseCase.execute - canal no encontrado', { channelId })
      throw new NotFoundError('Channel')
    }

    return toChannelResponse(channel)
  }
}

// ==========================================
// TOGGLE CHANNEL USE CASE
// ==========================================
export class ToggleChannelUseCase {
  constructor(private readonly channelRepository: IChannelRepository) {}

  async execute(channelId: string, enabled: boolean): Promise<ChannelResponseDTO> {
    logger.info('ToggleChannelUseCase.execute', { channelId, enabled })

    const channel = await this.channelRepository.findById(channelId)
    if (!channel) {
      logger.warn('ToggleChannelUseCase.execute - canal no encontrado', { channelId })
      throw new NotFoundError('Channel')
    }

    const updatedChannel = await this.channelRepository.update(channelId, { enabled })

    logger.info('ToggleChannelUseCase.execute completed', { channelId, enabled })

    return toChannelResponse(updatedChannel)
  }
}

// ==========================================
// GET ENABLED CHANNELS USE CASE
// ==========================================
export class GetEnabledChannelsUseCase {
  constructor(private readonly channelRepository: IChannelRepository) {}

  async execute(): Promise<ChannelResponseDTO[]> {
    logger.info('GetEnabledChannelsUseCase.execute')
    const channels = await this.channelRepository.findEnabled()
    return channels.map(toChannelResponse)
  }
}
