// Value Object: Email
// Immutable object representing a validated email address

export class Email {
  private readonly value: string

  private constructor(email: string) {
    this.value = email.toLowerCase().trim()
  }

  static create(email: string): Email {
    if (!Email.isValid(email)) {
      throw new Error(`Invalid email address: ${email}`)
    }
    return new Email(email)
  }

  static isValid(email: string): boolean {
    if (!email || typeof email !== 'string') {
      return false
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email.trim())
  }

  static createOrNull(email: string | null | undefined): Email | null {
    if (!email) return null
    try {
      return Email.create(email)
    } catch {
      return null
    }
  }

  getValue(): string {
    return this.value
  }

  getDomain(): string {
    return this.value.split('@')[1]
  }

  getLocalPart(): string {
    return this.value.split('@')[0]
  }

  equals(other: Email): boolean {
    return this.value === other.value
  }

  toString(): string {
    return this.value
  }
}
