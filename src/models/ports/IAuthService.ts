import type { User } from '../User'

/**
 * Puerto del Servicio de Autenticación (Clean Architecture - DIP)
 */
export interface IAuthService {
  getCurrentUser(): Promise<User | null>
  login(email: string, password: string): Promise<User>
  register(name: string, email: string, password: string): Promise<User>
  logout(): Promise<void>
  verifyEmail(token: string): Promise<string>
  resendVerification(): Promise<string>
  forgotPassword(email: string): Promise<string>
  resetPassword(token: string, newPassword: string): Promise<string>
}
