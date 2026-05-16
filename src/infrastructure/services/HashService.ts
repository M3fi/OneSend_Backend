// Hash Service - Password hashing using bcryptjs
// Implements IHashService port

import { hash, compare } from 'bcryptjs'
import type { IHashService } from '@/src/domain/ports'

const SALT_ROUNDS = 12

export class HashService implements IHashService {
  async hash(password: string): Promise<string> {
    return hash(password, SALT_ROUNDS)
  }

  async compare(password: string, hashedPassword: string): Promise<boolean> {
    return compare(password, hashedPassword)
  }
}

// Singleton instance
export const hashService = new HashService()
