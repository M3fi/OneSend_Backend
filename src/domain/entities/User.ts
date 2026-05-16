// Domain Entity: User
// Pure domain object with no external dependencies

export interface UserProps {
  id: string
  email: string
  password: string
  name: string
  role: 'user' | 'admin'
  createdAt: Date
  updatedAt: Date
}

export class User {
  readonly id: string
  readonly email: string
  readonly password: string
  readonly name: string
  readonly role: 'user' | 'admin'
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: UserProps) {
    this.id = props.id
    this.email = props.email
    this.password = props.password
    this.name = props.name
    this.role = props.role
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  // Domain logic
  isAdmin(): boolean {
    return this.role === 'admin'
  }

  // Create a safe version without password
  toSafeObject(): Omit<UserProps, 'password'> {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      role: this.role,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }

  // Create new User with updated fields
  update(updates: Partial<Pick<UserProps, 'name' | 'email' | 'password' | 'role'>>): User {
    return new User({
      ...this,
      ...updates,
      updatedAt: new Date(),
    })
  }
}

// Factory function for creating User instances
export function createUser(props: Omit<UserProps, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): User {
  return new User({
    id: props.id || generateId(),
    email: props.email,
    password: props.password,
    name: props.name,
    role: props.role,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
}

function generateId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}
