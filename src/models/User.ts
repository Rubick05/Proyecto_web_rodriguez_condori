/**
 * Entidad de Dominio: User (Usuario autenticado)
 */
export interface User {
  id: string
  email: string
  name: string
  emailVerified?: boolean
  avatarUrl?: string
}
