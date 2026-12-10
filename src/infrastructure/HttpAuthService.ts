import type { User } from '../models/User'
import type { IAuthService } from '../models/ports/IAuthService'

/**
 * Adaptador de Infraestructura: Autenticación vía Backend (/api/auth/*)
 */
export class HttpAuthService implements IAuthService {
  private baseUrl: string

  constructor(baseUrl: string = '/api/auth') {
    this.baseUrl = baseUrl
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const res = await fetch(`${this.baseUrl}/me`, {
        credentials: 'include',
      })
      if (!res.ok) return null
      const data = (await res.json()) as { user?: User | null }
      return data.user ?? null
    } catch {
      return null
    }
  }

  async login(email: string, password: string): Promise<User> {
    const res = await fetch(`${this.baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })

    const data = (await res.json()) as { user?: User; error?: string }
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'No se pudo iniciar sesión')
    }
    return data.user
  }

  async register(name: string, email: string, password: string): Promise<User> {
    const res = await fetch(`${this.baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name, email, password }),
    })

    const data = (await res.json()) as { user?: User; error?: string }
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'No se pudo crear la cuenta')
    }
    return data.user
  }

  async logout(): Promise<void> {
    await fetch(`${this.baseUrl}/logout`, {
      method: 'POST',
      credentials: 'include',
    })
  }
}
