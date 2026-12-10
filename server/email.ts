import { Resend } from 'resend'

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey || apiKey.startsWith('re_tu_api_key')) {
    return null
  }
  return new Resend(apiKey)
}

function getFromEmail(): string {
  return process.env.RESEND_FROM_EMAIL || 'Presentaciones App <onboarding@resend.dev>'
}

export async function sendVerificationEmail(
  to: string,
  name: string,
  verifyUrl: string,
): Promise<{ sent: boolean }> {
  const resend = getResendClient()
  if (!resend) {
    console.info(`[Resend] RESEND_API_KEY no configurado. Link de verificación para ${to}: ${verifyUrl}`)
    return { sent: false }
  }

  const { error } = await resend.emails.send({
    from: getFromEmail(),
    to,
    subject: 'Confirma tu correo en Presentaciones App',
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #1e293b; margin-top: 0;">¡Hola, ${name}!</h2>
        <p style="color: #475569; line-height: 1.6;">
          Gracias por registrarte. Haz clic en el botón de abajo para verificar tu correo electrónico y asegurar tu cuenta:
        </p>
        <p style="margin: 24px 0;">
          <a href="${verifyUrl}" style="background: #4f46e5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">
            Verificar mi correo
          </a>
        </p>
        <p style="color: #94a3b8; font-size: 12px;">
          Este enlace expira en 24 horas. Si no creaste esta cuenta, puedes ignorar este mensaje.
        </p>
      </div>
    `,
  })

  if (error) {
    console.error('[Resend] Error enviando verificación:', error)
    return { sent: false }
  }
  return { sent: true }
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string,
): Promise<{ sent: boolean }> {
  const resend = getResendClient()
  if (!resend) {
    console.info(`[Resend] RESEND_API_KEY no configurado. Link de recuperación para ${to}: ${resetUrl}`)
    return { sent: false }
  }

  const { error } = await resend.emails.send({
    from: getFromEmail(),
    to,
    subject: 'Restablece tu contraseña - Presentaciones App',
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #1e293b; margin-top: 0;">Recuperación de contraseña</h2>
        <p style="color: #475569; line-height: 1.6;">
          Hola ${name}, recibimos una solicitud para cambiar tu contraseña. Haz clic en el botón para crear una nueva:
        </p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #4f46e5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">
            Cambiar contraseña
          </a>
        </p>
        <p style="color: #94a3b8; font-size: 12px;">
          Este enlace es válido por 30 minutos. Si no solicitaste este cambio, ignora este correo.
        </p>
      </div>
    `,
  })

  if (error) {
    console.error('[Resend] Error enviando reset:', error)
    return { sent: false }
  }
  return { sent: true }
}
