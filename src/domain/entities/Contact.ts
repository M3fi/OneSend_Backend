// Domain Entity: Contact
// Pure domain object representing a contact in the messaging system

export interface ContactProps {
  id: string
  name: string
  email: string | null
  phone: string | null
  telegram: string | null
  notes: string | null
  tags: string[]
  userId: string
  createdAt: Date
  updatedAt: Date
}

export class Contact {
  readonly id: string
  readonly name: string
  readonly email: string | null
  readonly phone: string | null
  readonly telegram: string | null
  readonly notes: string | null
  readonly tags: string[]
  readonly userId: string
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ContactProps) {
    this.id = props.id
    this.name = props.name
    this.email = props.email
    this.phone = props.phone
    this.telegram = props.telegram
    this.notes = props.notes
    this.tags = props.tags
    this.userId = props.userId
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  // Domain logic: Check available channels for this contact
  getAvailableChannels(): string[] {
    const channels: string[] = []
    if (this.email) channels.push('email')
    if (this.phone) channels.push('sms')
    if (this.telegram) channels.push('telegram')
    return channels
  }

  // Check if contact can receive messages via specific channel
  canReceiveVia(channel: string): boolean {
    switch (channel) {
      case 'email':
        return !!this.email
      case 'sms':
      case 'instagram':
        return !!this.phone
      case 'telegram':
        return !!this.telegram
      default:
        return false
    }
  }

  // Get contact address for a specific channel
  getAddressFor(channel: string): string | null {
    switch (channel) {
      case 'email':
        return this.email
      case 'sms':
      case 'instagram':
        return this.phone
      case 'telegram':
        return this.telegram
      default:
        return null
    }
  }

  // Check if contact has a specific tag
  hasTag(tag: string): boolean {
    return this.tags.includes(tag.toLowerCase())
  }

  // Create new Contact with updated fields
  update(updates: Partial<Omit<ContactProps, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>): Contact {
    return new Contact({
      ...this,
      ...updates,
      updatedAt: new Date(),
    })
  }

  toObject(): ContactProps {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      telegram: this.telegram,
      notes: this.notes,
      tags: this.tags,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }
}

// Factory function for creating Contact instances
export function createContact(
  props: Omit<ContactProps, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Contact {
  return new Contact({
    id: props.id || generateId(),
    name: props.name,
    email: props.email,
    phone: props.phone,
    telegram: props.telegram,
    notes: props.notes,
    tags: props.tags,
    userId: props.userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
}

function generateId(): string {
  return `contact_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}
