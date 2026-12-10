import React, { useState } from 'react'
import type { User } from '../../models/User'
import { Cloud, FolderOpen, LogIn, LogOut, ChevronDown, X, Loader2 } from 'lucide-react'

export interface AuthHeaderButtonProps {
  user: User | null
  isAuthLoading: boolean
  authError?: string | null
  onLogin: (email: string, password: string) => Promise<void>
  onRegister: (name: string, email: string, password: string) => Promise<void>
  onLogout: () => Promise<void>
  onOpenCloudProjects: () => void
  onClearAuthError?: () => void
}

export const AuthHeaderButton: React.FC<AuthHeaderButtonProps> = ({
  user,
  isAuthLoading,
  authError,
  onLogin,
  onRegister,
  onLogout,
  onOpenCloudProjects,
  onClearAuthError,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    try {
      if (mode === 'login') {
        await onLogin(email, password)
      } else {
        await onRegister(name, email, password)
      }
      setModalOpen(false)
      setPassword('')
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Error de autenticación')
    }
  }

  if (user) {
    return (
      <div className="relative flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenCloudProjects}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
          title="Ver tus presentaciones guardadas en Neon"
        >
          <Cloud className="w-3.5 h-3.5 text-emerald-600" />
          <span>Mis Proyectos</span>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
        >
          <div className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <span className="hidden lg:inline text-xs font-semibold text-slate-700 max-w-[110px] truncate">
            {user.name}
          </span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 top-full mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-30 text-xs">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="font-bold text-slate-800 truncate">{user.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  <Cloud className="w-2.5 h-2.5" /> Sincronizado con Neon
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onOpenCloudProjects()
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 font-medium"
              >
                <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
                Mis Presentaciones en la Nube
              </button>
              <button
                type="button"
                onClick={async () => {
                  setMenuOpen(false)
                  await onLogout()
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-rose-600 hover:bg-rose-50 font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cerrar sesión
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setLocalError(null)
          onClearAuthError?.()
          setModalOpen(true)
        }}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>Iniciar sesión</span>
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  {mode === 'login' ? 'Iniciar Sesión (Neon Cloud)' : 'Crear Cuenta'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex border-b border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setLocalError(null)
                }}
                className={`flex-1 py-2.5 ${
                  mode === 'login'
                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Ya tengo cuenta
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register')
                  setLocalError(null)
                }}
                className={`flex-1 py-2.5 ${
                  mode === 'register'
                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Registrarme
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              {mode === 'register' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. José Miguel"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Correo electrónico</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Contraseña {mode === 'register' && <span className="text-slate-400">(mín. 6 caracteres)</span>}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {(localError || authError) && (
                <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 font-medium">
                  {localError || authError}
                </p>
              )}

              <button
                type="submit"
                disabled={isAuthLoading}
                className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {isAuthLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {mode === 'login' ? 'Entrar y Sincronizar' : 'Crear Cuenta y Guardar en Neon'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
