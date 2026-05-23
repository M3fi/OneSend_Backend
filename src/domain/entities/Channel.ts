// Domain Entity: Channel
// Represents a messaging channel (email, telegram, sms, etc.)

export type ChannelType = 'email' | 'telegram' | 'sms' | 'whatsapp'

export interface ChannelConfig {
  type: string
  requiresConfig: string[]
  [key: string]: unknown
}

export interface ChannelProps {
  id: string
  name: ChannelType
  label: string
  description: string | null
  enabled: boolean
  config: ChannelConfig | null
  createdAt: Date
  updatedAt: Date
}

export class Channel {
  readonly id: string
  readonly name: ChannelType
  readonly label: string
  readonly description: string | null
  readonly enabled: boolean
  readonly config: ChannelConfig | null
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ChannelProps) {
    this.id = props.id
    this.name = props.name
    this.label = props.label
    this.description = props.description
    this.enabled = props.enabled
    this.config = props.config
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  // Domain logic: Check if channel is ready to use
  isReady(): boolean {
    return this.enabled
  }

  // Get required configuration keys
  getRequiredConfig(): string[] {
    return this.config?.requiresConfig || []
  }

  // Toggle channel enabled status
  toggle(): Channel {
    return new Channel({
      ...this,
      enabled: !this.enabled,
      updatedAt: new Date(),
    })
  }

  // Enable channel
  enable(): Channel {
    return new Channel({
      ...this,
      enabled: true,
      updatedAt: new Date(),
    })
  }

  // Disable channel
  disable(): Channel {
    return new Channel({
      ...this,
      enabled: false,
      updatedAt: new Date(),
    })
  }

  toObject(): ChannelProps {
    return {
      id: this.id,
      name: this.name,
      label: this.label,
      description: this.description,
      enabled: this.enabled,
      config: this.config,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }
}
