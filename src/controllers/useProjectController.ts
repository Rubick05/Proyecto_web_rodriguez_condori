import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { type Project, createDefaultProject } from '../models/Project'
import type { IProjectRepository } from '../models/ports/IProjectRepository'
import { IndexedDbProjectRepository } from '../infrastructure/IndexedDbProjectRepository'

export interface UseProjectControllerOptions {
  repository?: IProjectRepository
  projectId?: string
  autoSaveDelay?: number // ms para debounce de autoguardado (0 para desactivar)
  authReady?: boolean
  authKey?: string | null
}

export interface UseProjectControllerReturn {
  project: Project
  loadedRevision: number
  isLoading: boolean
  isSaving: boolean
  error: string | null
  saveProject: (customProject?: Project) => Promise<void>
  updateProjectMeta: (meta: Partial<Pick<Project, 'title' | 'author' | 'description'>>) => void
  setProject: React.Dispatch<React.SetStateAction<Project>>
  createNewProject: (title?: string, author?: string) => Promise<Project>
  loadProject: (id: string) => Promise<void>
  duplicateProject: (source: Project) => Promise<Project>
  renameProject: (id: string, newTitle: string) => Promise<void>
  importProjectFromJson: (jsonString: string) => Promise<Project>
}

/**
 * Hook Controlador: Gestión del Proyecto y Persistencia (Capa Controller)
 * 
 * Implementa Inversión de Dependencias al recibir cualquier adaptador que
 * satisfaga IProjectRepository (por defecto IndexedDbProjectRepository).
 */
export function useProjectController(options?: UseProjectControllerOptions): UseProjectControllerReturn {
  const repository = useMemo(() => options?.repository || new IndexedDbProjectRepository(), [options?.repository])
  const [project, setProject] = useState<Project>(() => createDefaultProject())
  const [loadedRevision, setLoadedRevision] = useState<number>(0)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const autoSaveDelay = options?.autoSaveDelay ?? 0
  const authReady = options?.authReady ?? true
  const authKey = options?.authKey ?? null

  // Última versión del proyecto confirmada en el repositorio (para detectar cambios pendientes)
  const lastPersistedRef = useRef<Project | null>(null)
  const projectRef = useRef<Project>(project)

  // Carga inicial desde el repositorio (espera a authReady para evitar condición de carrera con /api/auth/me)
  const loadInitial = useCallback(async () => {
    if (!authReady) {
      setIsLoading(true)
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      const allProjects = await repository.getAll()
      if (allProjects.length > 0) {
        const target = options?.projectId
          ? allProjects.find(p => p.id === options.projectId) || allProjects[0]
          : allProjects[0]
        lastPersistedRef.current = target
        setProject(target)
        setLoadedRevision((r) => r + 1)
      } else {
        const initial = createDefaultProject()
        await repository.save(initial)
        lastPersistedRef.current = initial
        setProject(initial)
        setLoadedRevision((r) => r + 1)
      }
    } catch (err) {
      console.error('[useProjectController] Error al cargar proyecto:', err)
      setError(err instanceof Error ? err.message : 'Error desconocido de persistencia')
    } finally {
      setIsLoading(false)
    }
  }, [repository, options?.projectId, authReady, authKey])

  useEffect(() => {
    loadInitial()
  }, [loadInitial])

  const saveProject = useCallback(async (customProject?: Project) => {
    const toSave = customProject || project
    setIsSaving(true)
    setError(null)
    try {
      await repository.save(toSave)
      lastPersistedRef.current = toSave
    } catch (err) {
      console.error('[useProjectController] Error al guardar proyecto:', err)
      setError(err instanceof Error ? err.message : 'Error al guardar')
    } finally {
      setIsSaving(false)
    }
  }, [repository, project])

  const updateProjectMeta = useCallback((meta: Partial<Pick<Project, 'title' | 'author' | 'description'>>) => {
    setProject(prev => {
      const updated: Project = {
        ...prev,
        ...meta,
        updatedAt: new Date().toISOString(),
      }
      return updated
    })
  }, [])

  const createNewProject = useCallback(async (title?: string, author?: string): Promise<Project> => {
    const newProj = createDefaultProject(title, author)
    setIsSaving(true)
    try {
      await repository.save(newProj)
      lastPersistedRef.current = newProj
      setProject(newProj)
      return newProj
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear proyecto')
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [repository])

  const loadProject = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const found = await repository.getById(id)
      if (found) {
        lastPersistedRef.current = found
        setProject(found)
        setLoadedRevision((r) => r + 1)
      } else {
        throw new Error(`Proyecto ${id} no encontrado`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar')
    } finally {
      setIsLoading(false)
    }
  }, [repository])

  const duplicateProject = useCallback(
    async (source: Project): Promise<Project> => {
      const now = new Date().toISOString()
      const copy: Project = {
        ...JSON.parse(JSON.stringify(source)),
        id: `project-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        title: `${source.title} (Copia)`,
        createdAt: now,
        updatedAt: now,
      }
      setIsSaving(true)
      try {
        await repository.save(copy)
        return copy
      } finally {
        setIsSaving(false)
      }
    },
    [repository],
  )

  const renameProject = useCallback(
    async (id: string, newTitle: string) => {
      const clean = newTitle.trim()
      if (!clean) return
      const now = new Date().toISOString()
      if (id === projectRef.current.id) {
        const updated = { ...projectRef.current, title: clean, updatedAt: now }
        await repository.save(updated)
        lastPersistedRef.current = updated
        setProject(updated)
        return
      }
      const existing = await repository.getById(id)
      if (!existing) return
      await repository.save({ ...existing, title: clean, updatedAt: now })
    },
    [repository],
  )

  const importProjectFromJson = useCallback(async (jsonString: string): Promise<Project> => {
    setIsSaving(true)
    setError(null)
    try {
      const parsed = JSON.parse(jsonString) as Partial<Project>
      if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
        throw new Error('El archivo JSON no contiene diapositivas válidas')
      }

      const importedProject: Project = {
        id: parsed.id || `project-${Date.now()}`,
        title: parsed.title || 'Proyecto Importado',
        author: parsed.author || '',
        description: parsed.description || '',
        slides: parsed.slides.map((s, idx) => ({
          ...s,
          order: typeof s.order === 'number' ? s.order : idx,
          id: s.id || `slide-${Date.now()}-${idx}`,
          title: s.title || `Diapositiva ${idx + 1}`,
          layout: s.layout || 'text-only',
          content: s.content || '',
          notes: s.notes || '',
          createdAt: s.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
        createdAt: parsed.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      await repository.save(importedProject)
      lastPersistedRef.current = importedProject
      setProject(importedProject)
      return importedProject
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al importar JSON'
      setError(msg)
      throw new Error(msg)
    } finally {
      setIsSaving(false)
    }
  }, [repository])

  // Autoguardado con debounce: persiste el proyecto tras `autoSaveDelay` ms sin cambios
  useEffect(() => {
    projectRef.current = project
    if (isLoading || autoSaveDelay <= 0) return
    if (project === lastPersistedRef.current) return

    const timer = setTimeout(() => {
      void saveProject(project)
    }, autoSaveDelay)
    return () => clearTimeout(timer)
  }, [project, isLoading, autoSaveDelay, saveProject])

  // Avisar y guardar cambios pendientes al cerrar, ocultar o recargar la pestaña
  useEffect(() => {
    const flushIfDirty = () => {
      if (lastPersistedRef.current && projectRef.current !== lastPersistedRef.current) {
        void repository.save(projectRef.current).then(() => {
          lastPersistedRef.current = projectRef.current
        }).catch(() => {})
      }
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushIfDirty()
      }
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (lastPersistedRef.current && projectRef.current !== lastPersistedRef.current) {
        flushIfDirty()
        event.preventDefault()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', flushIfDirty)
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', flushIfDirty)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [repository])

  return {
    project,
    loadedRevision,
    isLoading,
    isSaving,
    error,
    saveProject,
    updateProjectMeta,
    setProject,
    createNewProject,
    loadProject,
    duplicateProject,
    renameProject,
    importProjectFromJson,
  }
}
