import React, { useEffect, useState } from 'react'
import type { Project } from '../../models/Project'
import { Cloud, Plus, Trash2, X, Loader2, FolderOpen } from 'lucide-react'

export interface CloudProjectsModalProps {
  isOpen: boolean
  activeProjectId: string
  onClose: () => void
  onLoadAllProjects: () => Promise<Project[]>
  onSelectProject: (id: string) => Promise<void>
  onCreateNewProject: () => Promise<void>
  onDeleteProject: (id: string) => Promise<void>
}

export const CloudProjectsModal: React.FC<CloudProjectsModalProps> = ({
  isOpen,
  activeProjectId,
  onClose,
  onLoadAllProjects,
  onSelectProject,
  onCreateNewProject,
  onDeleteProject,
}) => {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = async () => {
    setLoading(true)
    try {
      const list = await onLoadAllProjects()
      setProjects(list)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      void refresh()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800">Mis Presentaciones (Neon Cloud)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-2">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-slate-500 gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando presentaciones desde Neon...
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Aún no tienes presentaciones guardadas en la nube.
            </div>
          ) : (
            projects.map((p) => {
              const isCurrent = p.id === activeProjectId
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                    isCurrent
                      ? 'border-indigo-500 bg-indigo-50/50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-800 truncate">{p.title}</span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                          Actual
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {p.slides.length} diapositiva(s) · Actualizado{' '}
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onSelectProject(p.id)
                          onClose()
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> Abrir
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteProject(p.id)
                        await refresh()
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                      title="Eliminar presentación"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={async () => {
              await onCreateNewProject()
              onClose()
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Nueva Presentación
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
