// Domain Events and Error Types
// Business-level error definitions that belong to the domain layer

export class DomainError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DomainError'
  }
}

export class EntityNotFoundError extends DomainError {
  constructor(entityName: string, id: string) {
    super(`${entityName} with id '${id}' not found`)
  }
}

export class InvalidStateError extends DomainError {
  constructor(message: string) {
    super(message)
  }
}