// Value Object: PhoneNumber
// Immutable object representing a validated phone number

export class PhoneNumber {
  private readonly value: string
  private readonly countryCode: string | null

  private constructor(phone: string, countryCode: string | null) {
    this.value = phone
    this.countryCode = countryCode
  }

  static create(phone: string): PhoneNumber {
    if (!PhoneNumber.isValid(phone)) {
      throw new Error(`Invalid phone number: ${phone}`)
    }
    const normalized = PhoneNumber.normalize(phone)
    const countryCode = PhoneNumber.extractCountryCode(normalized)
    return new PhoneNumber(normalized, countryCode)
  }

  static isValid(phone: string): boolean {
    if (!phone || typeof phone !== 'string') {
      return false
    }
    // Remove all non-digit characters except +
    const cleaned = phone.replace(/[^\d+]/g, '')
    // Check if it has at least 7 digits (minimum for most countries)
    const digitCount = cleaned.replace(/\D/g, '').length
    return digitCount >= 7 && digitCount <= 15
  }

  static createOrNull(phone: string | null | undefined): PhoneNumber | null {
    if (!phone) return null
    try {
      return PhoneNumber.create(phone)
    } catch {
      return null
    }
  }

  private static normalize(phone: string): string {
    // Remove all non-digit characters except +
    let cleaned = phone.replace(/[^\d+]/g, '')
    
    // Ensure + is only at the start
    if (cleaned.includes('+') && !cleaned.startsWith('+')) {
      cleaned = cleaned.replace(/\+/g, '')
    }
    
    return cleaned
  }

  private static extractCountryCode(phone: string): string | null {
    if (!phone.startsWith('+')) return null
    
    // Common country codes (simplified)
    const codes: Record<string, number> = {
      '1': 1,   // US/Canada
      '44': 2,  // UK
      '34': 2,  // Spain
      '52': 2,  // Mexico
      '55': 2,  // Brazil
      '91': 2,  // India
      '86': 2,  // China
    }

    const withoutPlus = phone.substring(1)
    
    for (const [code, length] of Object.entries(codes)) {
      if (withoutPlus.startsWith(code)) {
        return `+${code}`
      }
    }
    
    // Default: assume first 1-3 digits are country code
    return `+${withoutPlus.substring(0, Math.min(3, withoutPlus.length))}`
  }

  getValue(): string {
    return this.value
  }

  getCountryCode(): string | null {
    return this.countryCode
  }

  // Format for display (basic formatting)
  format(): string {
    if (this.value.startsWith('+')) {
      return this.value
    }
    return `+${this.value}`
  }

  equals(other: PhoneNumber): boolean {
    return this.value === other.value
  }

  toString(): string {
    return this.value
  }
}
