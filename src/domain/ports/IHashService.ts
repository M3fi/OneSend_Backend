// Port: IHashService
// Interface for password hashing operations

export interface IHashService {
  hash(password: string): Promise<string>
  compare(password: string, hash: string): Promise<boolean>
}