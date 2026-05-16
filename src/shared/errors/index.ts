// Application Errors
// Custom error classes for the application

export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = true

    Object.setPrototypeOf(this, AppError.prototype)
    Error.captureStackTrace(this, this.constructor)
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        statusCode: this.statusCode,
      },
    }
  }
}

export class ValidationError extends AppError {
  public readonly errors: Record<string, string[]>

  constructor(message: string, errors: Record<string, string[]> = {}) {
    super(message, 400, 'VALIDATION_ERROR')
    this.errors = errors
    Object.setPrototypeOf(this, ValidationError.prototype)
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        statusCode: this.statusCode,
        errors: this.errors,
      },
    }
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'No autorizado') {
    super(message, 401, 'UNAUTHORIZED')
    Object.setPrototypeOf(this, UnauthorizedError.prototype)
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Prohibido') {
    super(message, 403, 'FORBIDDEN')
    Object.setPrototypeOf(this, ForbiddenError.prototype)
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} no encontrado`, 404, 'NOT_FOUND')
    Object.setPrototypeOf(this, NotFoundError.prototype)
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'El recurso ya existe') {
    super(message, 409, 'CONFLICT')
    Object.setPrototypeOf(this, ConflictError.prototype)
  }
}

export class ChannelError extends AppError {
  public readonly channel: string

  constructor(channel: string, message: string) {
    super(message, 503, 'CHANNEL_ERROR')
    this.channel = channel
    Object.setPrototypeOf(this, ChannelError.prototype)
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        statusCode: this.statusCode,
        channel: this.channel,
      },
    }
  }
}

// Helper to check if error is operational (expected)
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational
  }
  return false
}

// Helper to format error for API response
export function formatError(error: Error): {
  statusCode: number
  body: { error: { code: string; message: string; errors?: Record<string, string[]> } }
} {
  if (error instanceof ValidationError) {
    return {
      statusCode: error.statusCode,
      body: error.toJSON(),
    }
  }

  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: error.toJSON(),
    }
  }

  // Unknown error
  return {
    statusCode: 500,
    body: {
      error: {
        code: 'INTERNAL_ERROR',
        message: process.env.NODE_ENV === 'production' 
          ? 'Ocurrió un error inesperado' 
          : error.message,
      },
    },
  }
}
