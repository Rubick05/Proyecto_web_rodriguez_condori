import { useState, useEffect, useCallback, useMemo } from 'react'
import type { User } from '../models/User'
import type { IAuthService } from '../models/ports/IAuthService'
import { HttpAuthService } from '../infrastructure/HttpAuthService'

export interface UseAuthControllerReturn {
  user: User | null
  isAuthLoading: boolean
  authError: string | null
  login: (email: string, password: string) => Promise<User>
  register: (name: string, email: string, password: string) => Promise<User>
  logout: () => Promise<void>
  clearAuthError: () => void
}

export function useAuthController(customService?: IAuthService): UseAuthControllerReturn {
  const authService = useMemo(() => customService || new HttpAuthService(), [customService])
  const [user, setUser] = useState<User | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    authService
      .getCurrentUser()
      .then((current) => {
        if (active) setUser(current)
      })
      .finally(() => {
        if (active) setIsAuthLoading(false)
      })
    return () => {
      active = false
    }
  }, [authService])

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      setAuthError(null)
      setIsAuthLoading(true)
      try {
        const loggedUser = await authService.login(email, password)
        setUser(loggedUser)
        return loggedUser
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al iniciar sesión'
        setAuthError(msg)
        throw err
      } finally {
        setIsAuthLoading(false)
      }
    },
    [authService],
  )

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      setAuthError(null)
      setIsAuthLoading(true)
      try {
        const createdUser = await authService.register(name, email, password)
        setUser(createdUser)
        return createdUser
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al crear cuenta'
        setAuthError(msg)
        throw err
      } finally {
        setIsAuthLoading(false)
      }
    },
    [authService],
  )

  const logout = useCallback(async () => {
    setAuthError(null)
    await authService.logout()
    setUser(null)
  }, [authService])

  const clearAuthError = useCallback(() => setAuthError(null), [])

  return {
    user,
    isAuthLoading,
    authError,
    login,
    register,
    logout,
    clearAuthError,
  }
}
