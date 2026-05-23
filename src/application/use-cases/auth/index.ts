// Auth Use Cases
// Orchestrate authentication operations

import type { IUserRepository } from '@/src/domain/repositories/IUserRepository'
import type { IHashService, IJwtService, TokenPayload } from '@/src/domain/ports'
import type {
  LoginDTO,
  RegisterDTO,
  AuthResponseDTO,
  CurrentUserDTO,
} from '@/src/application/dtos/auth.dto'
import { logger } from '@/src/shared/logger'
import { UnauthorizedError, ConflictError } from '@/src/shared/errors'

// ==========================================
// LOGIN USE CASE
// ==========================================
export class LoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly hashService: IHashService,
    private readonly jwtService: IJwtService
  ) {}

  async execute(dto: LoginDTO): Promise<AuthResponseDTO> {
    logger.info('LoginUseCase.execute', { email: dto.email })

    const user = await this.userRepository.findByEmail(dto.email)
    if (!user) {
      logger.warn('LoginUseCase.execute - usuario no encontrado', { email: dto.email })
      throw new UnauthorizedError('Invalid email or password')
    }

    const isValidPassword = await this.hashService.compare(dto.password, user.password)
    if (!isValidPassword) {
      logger.warn('LoginUseCase.execute - password invalida', { email: dto.email })
      throw new UnauthorizedError('Invalid email or password')
    }

    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    }
    const token = this.jwtService.sign(tokenPayload)
    const expiresAt = this.jwtService.getExpirationDate()

    logger.info('LoginUseCase.execute completed', { userId: user.id })

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      token,
      expiresAt: expiresAt.toISOString(),
    }
  }
}

// ==========================================
// REGISTER USE CASE
// ==========================================
export class RegisterUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly hashService: IHashService,
    private readonly jwtService: IJwtService
  ) {}

  async execute(dto: RegisterDTO): Promise<AuthResponseDTO> {
    logger.info('RegisterUseCase.execute', { email: dto.email })

    const existingUser = await this.userRepository.findByEmail(dto.email)
    if (existingUser) {
      logger.warn('RegisterUseCase.execute - email ya registrado', { email: dto.email })
      throw new ConflictError('Email already registered')
    }

    const hashedPassword = await this.hashService.hash(dto.password)

    const user = await this.userRepository.create({
      email: dto.email,
      password: hashedPassword,
      name: dto.name,
      role: 'user',
    })

    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    }
    const token = this.jwtService.sign(tokenPayload)
    const expiresAt = this.jwtService.getExpirationDate()

    logger.info('RegisterUseCase.execute completed', { userId: user.id })

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      token,
      expiresAt: expiresAt.toISOString(),
    }
  }
}

// ==========================================
// GET CURRENT USER USE CASE
// ==========================================
export class GetCurrentUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(userId: string): Promise<CurrentUserDTO> {
    logger.info('GetCurrentUserUseCase.execute', { userId })

    const user = await this.userRepository.findById(userId)
    if (!user) {
      logger.warn('GetCurrentUserUseCase.execute - usuario no encontrado', { userId })
      throw new UnauthorizedError('User not found')
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    }
  }
}
