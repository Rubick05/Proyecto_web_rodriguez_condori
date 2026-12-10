import { useState, useEffect, useCallback, useMemo } from 'react'
import type { User } from '../models/User'
import type { IAuthService } from '../models/ports/IAuthService'
import { HttpAuthService } from '../infrastructure/HttpAuthService'

export interface UseAuthControllerReturn {
  user: User | null
  isAuthLoading: boolean
  authError: string | null
  authNotice: string | null
  resetTokenFromUrl: string | null
  login: (email: string, password: string) => Promise<User>
  register: (name: string, email: string, password: string) => Promise<User>
  logout: () => Promise<void>
  resendVerification: () => Promise<string>
  forgotPassword: (email: string) => Promise<string>
  resetPassword: (token: string, newPassword: string) => Promise<string>
  clearAuthError: () => void
  clearAuthNotice: () => void
  clearResetToken: () => void
}

export function useAuthController(customService?: IAuthService): UseAuthControllerReturn {
  const authService = useMemo(() => customService || new HttpAuthService(), [customService])
  const [user, setUser] = useState<User | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)
  const [resetTokenFromUrl, setResetTokenFromUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(window.location.search)
    const verifyToken = params.get('verifyToken')
    const resetToken = params.get('resetToken')

    if (resetToken) {
      setResetTokenFromUrl(resetToken)
      window.history.replaceState({}, '', window.location.pathname)
    }

    const init = async () => {
      if (verifyToken) {
        try {
          const msg = await authService.verifyEmail(verifyToken)
          if (active) setAuthNotice(msg)
        } catch (err) {
          if (active) {
            setAuthError(err instanceof Error ? err.message : 'Error al verificar correo')
          }
        } finally {
          window.history.replaceState({}, '', window.location.pathname)
        }
      }

      const current = await authService.getCurrentUser()
      if (active) setUser(current)
    }

    init().finally(() => {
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

  const resendVerification = useCallback(async () => {
    const msg = await authService.resendVerification()
    setAuthNotice(msg)
    return msg
  }, [authService])

  const forgotPassword = useCallback(
    async (email: string) => {
      return authService.forgotPassword(email)
    },
    [authService],
  )

  const resetPassword = useCallback(
    async (token: string, newPassword: string) => {
      const msg = await authService.resetPassword(token, newPassword)
      setResetTokenFromUrl(null)
      setAuthNotice(msg)
      return msg
    },
    [authService],
  )

  return {
    user,
    isAuthLoading,
    authError,
    authNotice,
    resetTokenFromUrl,
    login,
    register,
    logout,
    resendVerification,
    forgotPassword,
    resetPassword,
    clearAuthError: useCallback(() => setAuthError(null), []),
    clearAuthNotice: useCallback(() => setAuthNotice(null), []),
    clearResetToken: useCallback(() => setResetTokenFromUrl(null), []),
  }
}
