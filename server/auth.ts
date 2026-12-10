import crypto from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import type { Request, Response, NextFunction } from 'express'

export const SESSION_COOKIE_NAME = 'slides_session'

export interface SessionPayload {
  userId: string
  email: string
  name: string
  emailVerified?: boolean
  avatarUrl?: string
}

export function generateRawToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET || 'dev-fallback-secret-change-in-env-local-32chars'
  return new TextEncoder().encode(secret)
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':')
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(keyHex, 'hex')
  if (derived.length !== keyBuf.length) return false
  return crypto.timingSafeEqual(derived, keyBuf)
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecret())
}

export async function readSessionFromRequest(req: Request): Promise<SessionPayload | null> {
  const token = req.cookies?.[SESSION_COOKIE_NAME]
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getJwtSecret())
    if (!payload.userId || !payload.email) return null
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name || ''),
      emailVerified: Boolean(payload.emailVerified),
      avatarUrl: payload.avatarUrl ? String(payload.avatarUrl) : undefined,
    }
  } catch {
    return null
  }
}

export interface AuthenticatedRequest extends Request {
  sessionUser?: SessionPayload
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const session = await readSessionFromRequest(req)
  if (!session) {
    res.status(401).json({ error: 'Sesión no iniciada o expirada' })
    return
  }
  req.sessionUser = session
  next()
}
