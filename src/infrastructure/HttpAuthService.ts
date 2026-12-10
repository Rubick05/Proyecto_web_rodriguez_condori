import type { User } from '../models/User'
import type { IAuthService } from '../models/ports/IAuthService'

async function safeJson<T>(res: Response): Promise<T> {
  if (typeof res.text === 'function') {
    const text = await res.text()
    try {
      return JSON.parse(text) as T
    } catch {
      throw new Error(
        text.startsWith('A server error')
          ? 'Error del servidor (verifica las variables de entorno en Vercel)'
          : `Respuesta inválida del servidor (${res.status})`,
      )
    }
  }
  return (await res.json()) as T
}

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
      const data = await safeJson<{ user?: User | null }>(res)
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

    const data = await safeJson<{ user?: User; error?: string }>(res)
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

    const data = await safeJson<{ user?: User; error?: string }>(res)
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

  async verifyEmail(token: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token }),
    })
    const data = await safeJson<{ message?: string; error?: string }>(res)
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo verificar el correo')
    }
    return data.message || '¡Correo verificado correctamente!'
  }

  async resendVerification(): Promise<string> {
    const res = await fetch(`${this.baseUrl}/resend-verification`, {
      method: 'POST',
      credentials: 'include',
    })
    const data = await safeJson<{ message?: string; error?: string }>(res)
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo reenviar la verificación')
    }
    return data.message || 'Correo de verificación enviado.'
  }

  async forgotPassword(email: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await safeJson<{ message?: string; error?: string }>(res)
    if (!res.ok) {
      throw new Error(data.error || 'Error al solicitar recuperación')
    }
    return data.message || 'Revisa tu correo electrónico.'
  }

  async resetPassword(token: string, newPassword: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    })
    const data = await safeJson<{ message?: string; error?: string }>(res)
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo restablecer la contraseña')
    }
    return data.message || 'Contraseña actualizada.'
  }
}
