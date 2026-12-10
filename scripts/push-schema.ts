import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import fs from 'node:fs'
import path from 'node:path'
import { neon } from '@neondatabase/serverless'

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error('DATABASE_URL no encontrado en .env.local')
  }

  const sql = neon(databaseUrl)
  const schemaPath = path.resolve(process.cwd(), 'db/schema.sql')
  const rawSql = fs.readFileSync(schemaPath, 'utf-8')

  // Eliminar líneas de comentarios y luego separar por ';'
  const cleanedSql = rawSql
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')

  const statements = cleanedSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  for (const stmt of statements) {
    await sql.query(stmt)
  }

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `
  console.log('Tablas creadas/verificadas en Neon:', tables.map((t) => t.table_name))
}

main().catch((err) => {
  console.error('Error al aplicar schema en Neon:', err)
  process.exit(1)
})
