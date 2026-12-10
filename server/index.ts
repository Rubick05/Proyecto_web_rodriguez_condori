import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import express from 'express'
import cookieParser from 'cookie-parser'
import { v2 as cloudinary } from 'cloudinary'
import { getSql } from './db'
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  hashPassword,
  readSessionFromRequest,
  requireAuth,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth'

const app = express()
const PORT = Number(process.env.API_PORT || 3001)

app.use(express.json({ limit: '15mb' }))
app.use(cookieParser())

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret || cloudName === 'tu_cloud_name') {
    return null
  }
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  })
  return { cloudName, apiKey, apiSecret }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    neonConfigured: Boolean(getSql()),
    cloudinaryConfigured: Boolean(configureCloudinary()),
  })
})

// ==========================================
// AUTENTICACIÓN CON NEON (EMAIL + CONTRASEÑA)
// ==========================================
app.get('/api/auth/me', async (req, res) => {
  const session = await readSessionFromRequest(req)
  if (!session) {
    res.json({ user: null })
    return
  }
  res.json({
    user: {
      id: session.userId,
      email: session.email,
      name: session.name,
      avatarUrl: session.avatarUrl,
    },
  })
})

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body as {
      name?: string
      email?: string
      password?: string
    }
    const cleanEmail = (email || '').trim().toLowerCase()
    const cleanName = (name || '').trim()
    if (!cleanName || !cleanEmail || !password || password.length < 6) {
      res.status(400).json({
        error: 'Ingresa nombre, correo válido y contraseña de al menos 6 caracteres',
      })
      return
    }

    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL (Neon) no está configurado en .env.local' })
      return
    }

    const existing = await sql`SELECT id FROM users WHERE email = ${cleanEmail} LIMIT 1`
    if (existing.length > 0) {
      res.status(409).json({ error: 'Ya existe una cuenta registrada con este correo' })
      return
    }

    const passwordHash = hashPassword(password)
    const rows = await sql`
      INSERT INTO users (email, name, password_hash)
      VALUES (${cleanEmail}, ${cleanName}, ${passwordHash})
      RETURNING id, email, name, avatar_url
    `

    const dbUser = rows[0]
    const token = await createSessionToken({
      userId: String(dbUser.id),
      email: String(dbUser.email),
      name: String(dbUser.name),
      avatarUrl: dbUser.avatar_url ? String(dbUser.avatar_url) : undefined,
    })

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    })

    res.status(201).json({
      user: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        avatarUrl: dbUser.avatar_url || undefined,
      },
    })
  } catch (err) {
    console.error('[/api/auth/register]', err)
    res.status(500).json({ error: 'Error al registrar usuario en Neon' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string }
    const cleanEmail = (email || '').trim().toLowerCase()
    if (!cleanEmail || !password) {
      res.status(400).json({ error: 'Ingresa tu correo y contraseña' })
      return
    }

    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL (Neon) no está configurado en .env.local' })
      return
    }

    const rows = await sql`
      SELECT id, email, name, password_hash, avatar_url
      FROM users
      WHERE email = ${cleanEmail}
      LIMIT 1
    `
    if (rows.length === 0) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos' })
      return
    }

    const dbUser = rows[0]
    const valid = verifyPassword(password, String(dbUser.password_hash || ''))
    if (!valid) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos' })
      return
    }

    const token = await createSessionToken({
      userId: String(dbUser.id),
      email: String(dbUser.email),
      name: String(dbUser.name),
      avatarUrl: dbUser.avatar_url ? String(dbUser.avatar_url) : undefined,
    })

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    })

    res.json({
      user: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        avatarUrl: dbUser.avatar_url || undefined,
      },
    })
  } catch (err) {
    console.error('[/api/auth/login]', err)
    res.status(500).json({ error: 'Error al iniciar sesión' })
  }
})

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' })
  res.json({ ok: true })
})

// ==========================================
// PROYECTOS EN NEON POSTGRESQL
// ==========================================
app.get('/api/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    const rows = await sql`
      SELECT id, title, author, description, slides, created_at, updated_at
      FROM projects
      WHERE user_id = ${req.sessionUser!.userId}
      ORDER BY updated_at DESC
    `
    const projects = rows.map((r) => ({
      id: r.id,
      title: r.title,
      author: r.author,
      description: r.description || '',
      slides: r.slides || [],
      createdAt: new Date(r.created_at as string).toISOString(),
      updatedAt: new Date(r.updated_at as string).toISOString(),
    }))
    res.json({ projects })
  } catch (err) {
    console.error('[GET /api/projects]', err)
    res.status(500).json({ error: 'Error al consultar proyectos en Neon' })
  }
})

app.get('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    const rows = await sql`
      SELECT id, title, author, description, slides, created_at, updated_at
      FROM projects
      WHERE id = ${req.params.id} AND user_id = ${req.sessionUser!.userId}
      LIMIT 1
    `
    if (rows.length === 0) {
      res.status(404).json({ error: 'Proyecto no encontrado' })
      return
    }
    const r = rows[0]
    res.json({
      project: {
        id: r.id,
        title: r.title,
        author: r.author,
        description: r.description || '',
        slides: r.slides || [],
        createdAt: new Date(r.created_at as string).toISOString(),
        updatedAt: new Date(r.updated_at as string).toISOString(),
      },
    })
  } catch (err) {
    console.error('[GET /api/projects/:id]', err)
    res.status(500).json({ error: 'Error al obtener proyecto en Neon' })
  }
})

app.put('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    const { title, author, description, slides, createdAt, updatedAt } = req.body
    const slidesJson = JSON.stringify(slides || [])
    await sql`
      INSERT INTO projects (id, user_id, title, author, description, slides, created_at, updated_at)
      VALUES (
        ${req.params.id},
        ${req.sessionUser!.userId},
        ${title || 'Sin título'},
        ${author || req.sessionUser!.name},
        ${description || ''},
        ${slidesJson}::jsonb,
        ${createdAt || new Date().toISOString()}::timestamptz,
        ${updatedAt || new Date().toISOString()}::timestamptz
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        author = EXCLUDED.author,
        description = EXCLUDED.description,
        slides = EXCLUDED.slides,
        updated_at = EXCLUDED.updated_at
      WHERE projects.user_id = ${req.sessionUser!.userId}
    `
    res.json({ ok: true })
  } catch (err) {
    console.error('[PUT /api/projects/:id]', err)
    res.status(500).json({ error: 'Error al guardar proyecto en Neon' })
  }
})

app.delete('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    await sql`
      DELETE FROM projects
      WHERE id = ${req.params.id} AND user_id = ${req.sessionUser!.userId}
    `
    res.json({ ok: true })
  } catch (err) {
    console.error('[DELETE /api/projects/:id]', err)
    res.status(500).json({ error: 'Error al eliminar proyecto en Neon' })
  }
})

// ==========================================
// CLOUDINARY (FIRMA SEGURA Y BIBLIOTECA EN NEON)
// ==========================================
app.post('/api/media/sign', requireAuth, (req: AuthenticatedRequest, res) => {
  const cfg = configureCloudinary()
  if (!cfg) {
    res.status(503).json({ error: 'Cloudinary no está configurado en .env.local' })
    return
  }
  const timestamp = Math.round(Date.now() / 1000)
  const folder = `presentaciones/${req.sessionUser!.userId}`
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    cfg.apiSecret,
  )
  res.json({
    timestamp,
    signature,
    folder,
    apiKey: cfg.apiKey,
    cloudName: cfg.cloudName,
  })
})

app.get('/api/media', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    const rows = await sql`
      SELECT id, public_id, url, resource_type, format, width, height, bytes, created_at
      FROM media_assets
      WHERE user_id = ${req.sessionUser!.userId}
      ORDER BY created_at DESC
      LIMIT 50
    `
    const assets = rows.map((r) => ({
      id: r.id,
      publicId: r.public_id,
      url: r.url,
      resourceType: r.resource_type,
      format: r.format || undefined,
      width: r.width || undefined,
      height: r.height || undefined,
      bytes: r.bytes || undefined,
      createdAt: new Date(r.created_at as string).toISOString(),
    }))
    res.json({ assets })
  } catch (err) {
    console.error('[GET /api/media]', err)
    res.status(500).json({ error: 'Error al listar archivos multimedia' })
  }
})

app.post('/api/media', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    const { publicId, url, resourceType, format, width, height, bytes } = req.body
    const rows = await sql`
      INSERT INTO media_assets (user_id, public_id, url, resource_type, format, width, height, bytes)
      VALUES (
        ${req.sessionUser!.userId},
        ${publicId},
        ${url},
        ${resourceType === 'video' ? 'video' : 'image'},
        ${format ?? null},
        ${width ?? null},
        ${height ?? null},
        ${bytes ?? null}
      )
      RETURNING id, public_id, url, resource_type, format, width, height, bytes, created_at
    `
    const r = rows[0]
    res.json({
      asset: {
        id: r.id,
        publicId: r.public_id,
        url: r.url,
        resourceType: r.resource_type,
        format: r.format || undefined,
        width: r.width || undefined,
        height: r.height || undefined,
        bytes: r.bytes || undefined,
        createdAt: new Date(r.created_at as string).toISOString(),
      },
    })
  } catch (err) {
    console.error('[POST /api/media]', err)
    res.status(500).json({ error: 'Error al registrar archivo multimedia en Neon' })
  }
})

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[API Server] Escuchando en http://localhost:${PORT}`)
  })
}

export default app
