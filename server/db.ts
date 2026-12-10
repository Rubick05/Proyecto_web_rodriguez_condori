import { neon } from '@neondatabase/serverless'

/**
 * Devuelve una instancia SQL de Neon PostgreSQL si DATABASE_URL está configurado.
 */
export function getSql() {
  const databaseUrl = process.env.DATABASE_URL
  if (
    !databaseUrl ||
    !databaseUrl.startsWith('postgresql://') ||
    databaseUrl.includes('usuario:password')
  ) {
    return null
  }
  return neon(databaseUrl)
}
