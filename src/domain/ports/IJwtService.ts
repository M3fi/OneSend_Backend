// Port: IJwtService
// Interface for JWT token operations

export interface TokenPayload {
  userId: string
  email: string
  role: string
  iat?: number
  exp?: number
}

export interface IJwtService {
  sign(payload: TokenPayload): string
  verify(token: string): TokenPayload | null
  getExpirationDate(): Date
}