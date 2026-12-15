import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Project } from '../../models/Project'
import { SlideRenderer } from './SlideRenderer'
import {
  Cloud,
  Plus,
  Trash2,
  X,
  Loader2,
  FolderOpen,
  Search,
  Copy,
  Pencil,
  Check,
  Layers,
  Clock,
} from 'lucide-react'

export interface CloudProjectsModalProps {
  isOpen: boolean
  activeProjectId: string
  userName?: string
  onClose: () => void
  onLoadAllProjects: () => Promise<Project[]>
  onSelectProject: (id: string) => Promise<void>
  onCreateNewProject: (title?: string) => Promise<void>
  onDuplicateProject?: (project: Project) => Promise<void>
  onRenameProject?: (id: string, newTitle: string) => Promise<void>
  onDeleteProject: (id: string) => Promise<void>
}

const VIRTUAL_W = 960
const VIRTUAL_H = 540

const ProjectCoverPreview: React.FC<{ project: Project }> = React.memo(({ project }) => {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.26)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const update = () => {
      if (el.clientWidth > 0) setScale(el.clientWidth / VIRTUAL_W)
    }
    update()
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(update)
      obs.observe(el)
      return () => obs.disconnect()
    }
  }, [])

  const coverSlide = project.slides?.[0]

  return (
    <div
      ref={boxRef}
      className="relative w-full aspect-[16/9] bg-slate-100 rounded-t-xl overflow-hidden border-b border-slate-200/80"
    >
      {coverSlide ? (
        <div
          className="origin-top-left pointer-events-none select-none"
          style={{
            width: `${VIRTUAL_W}px`,
            height: `${VIRTUAL_H}px`,
            transform: `scale(${scale})`,
          }}
        >
          <SlideRenderer
            slide={coverSlide}
            isEditable={false}
            currentSlideIndex={0}
            totalSlides={project.slides.length}
          />
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
          Presentación vacía
        </div>
      )}
    </div>
  )
})

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Ahora'
  if (mins < 60) return `Hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `Hace ${hours} h`
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
}

export const CloudProjectsModal: React.FC<CloudProjectsModalProps> = ({
  isOpen,
  activeProjectId,
  userName,
  onClose,
  onLoadAllProjects,
  onSelectProject,
  onCreateNewProject,
  onDuplicateProject,
  onRenameProject,
  onDeleteProject,
}) => {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'recent' | 'title'>('recent')
  const [newTitle, setNewTitle] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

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

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const base = q
      ? projects.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            (p.author || '').toLowerCase().includes(q),
        )
      : [...projects]

    return base.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
  }, [projects, searchQuery, sortBy])

  if (!isOpen) return null

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    await onCreateNewProject(newTitle.trim() || undefined)
    setNewTitle('')
    onClose()
  }

  const handleSaveRename = async (id: string) => {
    if (onRenameProject && editingTitle.trim()) {
      setBusyId(id)
      try {
        await onRenameProject(id, editingTitle.trim())
        await refresh()
      } finally {
        setBusyId(null)
      }
    }
    setEditingId(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-5xl bg-slate-50 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header del Gestor */}
        <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">
                Mis Presentaciones {userName ? `· ${userName}` : ''}
              </h2>
              <p className="text-[11px] text-slate-400">
                {projects.length} proyecto(s) sincronizados con tu cuenta en Neon
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Búsqueda, Orden y Creación Rápida */}
        <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar presentación..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'title')}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:border-indigo-500"
            >
              <option value="recent">Más recientes</option>
              <option value="title">Nombre (A–Z)</option>
            </select>
          </div>

          <form onSubmit={handleCreate} className="flex items-center gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título nuevo (opcional)..."
              className="hidden sm:block text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 w-48 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Presentación</span>
            </button>
          </form>
        </div>

        {/* Grid Visual de Trabajos Guardados */}
        <div className="p-5 flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-2 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              <span>Cargando tus presentaciones desde Neon...</span>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-300">
              <Cloud className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                {searchQuery
                  ? 'No hay presentaciones que coincidan con tu búsqueda'
                  : 'Aún no tienes presentaciones guardadas'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Crea una nueva presentación arriba para guardarla en tu cuenta.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProjects.map((p) => {
                const isCurrent = p.id === activeProjectId
                const isBusy = busyId === p.id
                const isEditing = editingId === p.id

                return (
                  <div
                    key={p.id}
                    className={`group bg-white rounded-xl border transition-all flex flex-col overflow-hidden shadow-xs hover:shadow-md ${
                      isCurrent
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {/* Portada visual 16:9 clicable */}
                    <div
                      onClick={async () => {
                        await onSelectProject(p.id)
                        onClose()
                      }}
                      className="relative cursor-pointer"
                    >
                      <ProjectCoverPreview project={p} />

                      {isCurrent && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white shadow">
                          Abierta ahora
                        </span>
                      )}

                      <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/15 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 rounded-full bg-slate-900/85 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg">
                          <FolderOpen className="w-3.5 h-3.5" />
                          {isCurrent ? 'Seguir editando' : 'Abrir presentación'}
                        </span>
                      </div>
                    </div>

                    {/* Metadatos y Acciones */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void handleSaveRename(p.id)
                                if (e.key === 'Escape') setEditingId(null)
                              }}
                              className="flex-1 text-xs font-bold text-slate-800 border border-indigo-400 rounded px-2 py-1 focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveRename(p.id)}
                              className="p-1 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                              title="Guardar nombre"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              onClick={async () => {
                                await onSelectProject(p.id)
                                onClose()
                              }}
                              className="font-bold text-sm text-slate-800 truncate cursor-pointer hover:text-indigo-600"
                              title={p.title}
                            >
                              {p.title}
                            </h3>
                            {onRenameProject && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(p.id)
                                  setEditingTitle(p.title)
                                }}
                                className="p-1 text-slate-400 hover:text-indigo-600 rounded shrink-0"
                                title="Renombrar"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1.5">
                          <span className="flex items-center gap-1">
                            <Layers className="w-3 h-3 text-slate-400" />
                            {p.slides.length} slide(s)
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {formatRelativeDate(p.updatedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={async () => {
                            await onSelectProject(p.id)
                            onClose()
                          }}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                        >
                          <FolderOpen className="w-3.5 h-3.5" /> Abrir
                        </button>

                        <div className="flex items-center gap-1">
                          {onDuplicateProject && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyId(p.id)
                                try {
                                  await onDuplicateProject(p)
                                  await refresh()
                                } finally {
                                  setBusyId(null)
                                }
                              }}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Duplicar presentación"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  `¿Eliminar "${p.title}" de tu cuenta? Esta acción no se puede deshacer.`,
                                )
                              ) {
                                return
                              }
                              setBusyId(p.id)
                              try {
                                await onDeleteProject(p.id)
                                await refresh()
                              } finally {
                                setBusyId(null)
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Eliminar presentación"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
