import { spawn } from 'node:child_process'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
import { neon } from '@neondatabase/serverless'

const BASE_URL = `http://localhost:${process.env.API_PORT || 3001}`

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`)
      if (res.ok) return (await res.json()) as Record<string, unknown>
    } catch {
      // esperar
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error('Timeout esperando a que /api/health responda')
}

async function main() {
  const serverProc = spawn('npx.cmd', ['tsx', 'server/index.ts'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
  })

  try {
    const health = await waitForServer()
    console.log('1. /api/health:', JSON.stringify(health))
    if (!health.neonConfigured || !health.cloudinaryConfigured) {
      throw new Error('Neon o Cloudinary no figuran configurados en /api/health')
    }

    const testEmail = `e2e-${Date.now()}@test.local`
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Usuario E2E',
        email: testEmail,
        password: 'password123',
      }),
    })
    if (!regRes.ok) throw new Error(`Register falló: ${await regRes.text()}`)
    const setCookie = regRes.headers.get('set-cookie') || ''
    const cookieHeader = setCookie.split(';')[0]
    console.log('2. /api/auth/register OK -> cookie emitida:', Boolean(cookieHeader))

    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: cookieHeader },
    })
    const meJson = (await meRes.json()) as { user?: { email: string } }
    console.log('3. /api/auth/me OK -> user:', meJson.user?.email)

    const projId = `e2e-proj-${Date.now()}`
    const putRes = await fetch(`${BASE_URL}/api/projects/${projId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        title: 'Proyecto E2E Neon',
        author: 'Usuario E2E',
        slides: [{ id: 's1', title: 'Slide 1', layout: 'text-only', content: 'Hola Neon', order: 0 }],
      }),
    })
    if (!putRes.ok) throw new Error(`PUT project falló: ${await putRes.text()}`)

    const listRes = await fetch(`${BASE_URL}/api/projects`, {
      headers: { Cookie: cookieHeader },
    })
    const listJson = (await listRes.json()) as { projects: Array<{ id: string; title: string }> }
    console.log('4. /api/projects (PUT + GET) OK -> count:', listJson.projects.length, 'title:', listJson.projects[0]?.title)

    const signRes = await fetch(`${BASE_URL}/api/media/sign`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    })
    const signJson = (await signRes.json()) as { signature?: string; cloudName?: string }
    console.log('5. /api/media/sign (Cloudinary) OK -> cloudName:', signJson.cloudName, 'signed:', Boolean(signJson.signature))

    // Limpiar usuario de prueba en Neon (CASCADE borra su proyecto de prueba)
    const sql = neon(process.env.DATABASE_URL!)
    await sql`DELETE FROM users WHERE email = ${testEmail}`
    console.log('6. Limpieza E2E en Neon completada.')
  } finally {
    serverProc.kill()
  }
}

main().catch((err) => {
  console.error('Error en verificación E2E:', err)
  process.exit(1)
})
