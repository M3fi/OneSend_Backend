// JWT Service - Token generation and verification
// Implements IJwtService port

import jwt from 'jsonwebtoken'
import type { IJwtService, TokenPayload } from '@/src/domain/ports'
import { env } from '@/src/shared/config/env'

export class JwtService implements IJwtService {
  private readonly secret: string
  private readonly expiresIn: string

  constructor() {
    this.secret = env.JWT_SECRET
    this.expiresIn = env.JWT_EXPIRES_IN
  }

  sign(payload: TokenPayload): string {
    return jwt.sign(
      {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
      },
      this.secret,
      { expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'] }
    )
  }

  verify(token: string): TokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.secret) as TokenPayload
      return {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        iat: decoded.iat,
        exp: decoded.exp,
      }
    } catch {
      return null
    }
  }

  getExpirationDate(): Date {
    // Parse expiresIn string (e.g., "7d", "24h", "60m")
    const match = this.expiresIn.match(/^(\d+)([dhms])$/)
    if (!match) {
      return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Default 7 days
    }

    const value = parseInt(match[1], 10)
    const unit = match[2]

    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    }

    return new Date(Date.now() + value * multipliers[unit])
  }
}

// Singleton instance
export const jwtService = new JwtService()
