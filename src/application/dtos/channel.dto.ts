// Channel DTOs with Zod validation
import { z } from 'zod'

// Channel Response DTO
export interface ChannelResponseDTO {
  id: string
  name: string
  label: string
  description: string | null
  enabled: boolean
  isConfigured: boolean
  requiredConfig: string[]
}

// Toggle Channel DTO
export const ToggleChannelSchema = z.object({
  enabled: z.boolean(),
})

export type ToggleChannelDTO = z.infer<typeof ToggleChannelSchema>

// Channels List Response
export interface ChannelsListDTO {
  channels: ChannelResponseDTO[]
  total: number
  enabledCount: number
}
