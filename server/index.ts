import dotenv from 'dotenv'
if (!process.env.VERCEL) {
  dotenv.config({ path: '.env.local' })
  dotenv.config()
}

import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import { v2 as cloudinary } from 'cloudinary'
import { getSql } from './db.js'
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  generateRawToken,
  hashPassword,
  hashToken,
  readSessionFromRequest,
  requireAuth,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.js'
import { sendPasswordResetEmail, sendVerificationEmail } from './email.js'

const app = express()
const PORT = Number(process.env.API_PORT || 3001)

app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com; worker-src 'self' blob:; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
  )
  next()
})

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

function getAppBaseUrl(req: express.Request): string {
  const origin = req.headers.origin
  if (origin) return origin
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http'
  const host = req.get('host') || 'localhost:5173'
  return `${proto}://${host}`
}

// ==========================================
// AUTENTICACIÓN CON NEON (EMAIL + CONTRASEÑA + RESEND)
// ==========================================
app.get('/api/auth/me', async (req, res) => {
  const session = await readSessionFromRequest(req)
  if (!session) {
    res.json({ user: null })
    return
  }
  const sql = getSql()
  let emailVerified = Boolean(session.emailVerified)
  if (sql) {
    try {
      const rows = await sql`SELECT email_verified FROM users WHERE id = ${session.userId} LIMIT 1`
      if (rows.length > 0) emailVerified = Boolean(rows[0].email_verified)
    } catch {
      // mantener valor de sesión
    }
  }
  res.json({
    user: {
      id: session.userId,
      email: session.email,
      name: session.name,
      emailVerified,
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
      res.status(503).json({ error: 'DATABASE_URL (Neon) no está configurado' })
      return
    }

    const existing = await sql`SELECT id FROM users WHERE email = ${cleanEmail} LIMIT 1`
    if (existing.length > 0) {
      res.status(409).json({ error: 'Ya existe una cuenta registrada con este correo' })
      return
    }

    const passwordHash = hashPassword(password)
    const rows = await sql`
      INSERT INTO users (email, name, password_hash, email_verified)
      VALUES (${cleanEmail}, ${cleanName}, ${passwordHash}, false)
      RETURNING id, email, name, email_verified, avatar_url
    `

    const dbUser = rows[0]

    // Crear token de verificación de correo (24 horas)
    const rawVerifyToken = generateRawToken()
    await sql`
      INSERT INTO auth_tokens (user_id, token_hash, type, expires_at)
      VALUES (
        ${dbUser.id},
        ${hashToken(rawVerifyToken)},
        'verify_email',
        now() + interval '24 hours'
      )
    `
    const verifyUrl = `${getAppBaseUrl(req)}/?verifyToken=${rawVerifyToken}`
    const emailResult = await sendVerificationEmail(cleanEmail, cleanName, verifyUrl)

    const token = await createSessionToken({
      userId: String(dbUser.id),
      email: String(dbUser.email),
      name: String(dbUser.name),
      emailVerified: false,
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
        emailVerified: Boolean(dbUser.email_verified),
        avatarUrl: dbUser.avatar_url || undefined,
      },
      verificationEmailSent: emailResult.sent,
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
      res.status(503).json({ error: 'DATABASE_URL (Neon) no está configurado' })
      return
    }

    const rows = await sql`
      SELECT id, email, name, password_hash, email_verified, avatar_url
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
      emailVerified: Boolean(dbUser.email_verified),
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
        emailVerified: Boolean(dbUser.email_verified),
        avatarUrl: dbUser.avatar_url || undefined,
      },
    })
  } catch (err) {
    console.error('[/api/auth/login]', err)
    res.status(500).json({ error: 'Error al iniciar sesión' })
  }
})

app.post('/api/auth/verify-email', async (req, res) => {
  try {
    const { token } = req.body as { token?: string }
    if (!token) {
      res.status(400).json({ error: 'Token de verificación faltante' })
      return
    }
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }

    const rows = await sql`
      SELECT id, user_id
      FROM auth_tokens
      WHERE token_hash = ${hashToken(token)}
        AND type = 'verify_email'
        AND used_at IS NULL
        AND expires_at > now()
      LIMIT 1
    `
    if (rows.length === 0) {
      res.status(400).json({ error: 'El enlace de verificación es inválido o ha expirado' })
      return
    }

    const tokenRow = rows[0]
    await sql`UPDATE users SET email_verified = true, updated_at = now() WHERE id = ${tokenRow.user_id}`
    await sql`UPDATE auth_tokens SET used_at = now() WHERE id = ${tokenRow.id}`

    res.json({ ok: true, message: '¡Correo verificado correctamente!' })
  } catch (err) {
    console.error('[/api/auth/verify-email]', err)
    res.status(500).json({ error: 'Error al verificar el correo' })
  }
})

app.post('/api/auth/resend-verification', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }
    const rawVerifyToken = generateRawToken()
    await sql`
      INSERT INTO auth_tokens (user_id, token_hash, type, expires_at)
      VALUES (
        ${req.sessionUser!.userId},
        ${hashToken(rawVerifyToken)},
        'verify_email',
        now() + interval '24 hours'
      )
    `
    const verifyUrl = `${getAppBaseUrl(req)}/?verifyToken=${rawVerifyToken}`
    const emailResult = await sendVerificationEmail(
      req.sessionUser!.email,
      req.sessionUser!.name,
      verifyUrl,
    )
    res.json({
      ok: true,
      sent: emailResult.sent,
      message: emailResult.sent
        ? 'Correo de verificación reenviado. Revisa tu bandeja.'
        : 'RESEND_API_KEY no configurado en el servidor; enlace registrado en consola.',
    })
  } catch (err) {
    console.error('[/api/auth/resend-verification]', err)
    res.status(500).json({ error: 'Error al reenviar verificación' })
  }
})

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body as { email?: string }
    const cleanEmail = (email || '').trim().toLowerCase()
    if (!cleanEmail) {
      res.status(400).json({ error: 'Ingresa tu correo electrónico' })
      return
    }
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }

    const users = await sql`
      SELECT id, name, email FROM users WHERE email = ${cleanEmail} LIMIT 1
    `
    if (users.length > 0) {
      const u = users[0]
      const rawResetToken = generateRawToken()
      await sql`
        INSERT INTO auth_tokens (user_id, token_hash, type, expires_at)
        VALUES (
          ${u.id},
          ${hashToken(rawResetToken)},
          'reset_password',
          now() + interval '30 minutes'
        )
      `
      const resetUrl = `${getAppBaseUrl(req)}/?resetToken=${rawResetToken}`
      await sendPasswordResetEmail(String(u.email), String(u.name), resetUrl)
    }

    // Respuesta uniforme por seguridad (evita enumeración de correos)
    res.json({
      ok: true,
      message: 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
    })
  } catch (err) {
    console.error('[/api/auth/forgot-password]', err)
    res.status(500).json({ error: 'Error al procesar solicitud de recuperación' })
  }
})

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body as { token?: string; newPassword?: string }
    if (!token || !newPassword || newPassword.length < 6) {
      res.status(400).json({
        error: 'Token inválido o contraseña menor a 6 caracteres',
      })
      return
    }
    const sql = getSql()
    if (!sql) {
      res.status(503).json({ error: 'DATABASE_URL no configurado' })
      return
    }

    const rows = await sql`
      SELECT id, user_id
      FROM auth_tokens
      WHERE token_hash = ${hashToken(token)}
        AND type = 'reset_password'
        AND used_at IS NULL
        AND expires_at > now()
      LIMIT 1
    `
    if (rows.length === 0) {
      res.status(400).json({ error: 'El enlace de recuperación es inválido o ha expirado' })
      return
    }

    const tokenRow = rows[0]
    const newHash = hashPassword(newPassword)
    await sql`UPDATE users SET password_hash = ${newHash}, updated_at = now() WHERE id = ${tokenRow.user_id}`
    await sql`UPDATE auth_tokens SET used_at = now() WHERE id = ${tokenRow.id}`

    res.json({ ok: true, message: 'Contraseña actualizada. Ya puedes iniciar sesión.' })
  } catch (err) {
    console.error('[/api/auth/reset-password]', err)
    res.status(500).json({ error: 'Error al restablecer la contraseña' })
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

if (process.env.SERVE_STATIC === 'true') {
  const distDir = path.resolve(process.cwd(), 'dist')
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir))
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[API Server] Escuchando en http://localhost:${PORT}`)
  })
}

export default app
