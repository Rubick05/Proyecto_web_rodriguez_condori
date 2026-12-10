import type { Project } from '../models/Project'
import type { IProjectRepository } from '../models/ports/IProjectRepository'

/**
 * Adaptador de Infraestructura: Repositorio HTTP/REST conectado a Neon PostgreSQL.
 *
 * Cumple con IProjectRepository bajo el principio de Inversión de Dependencias (DIP).
 */
export class HttpMicroserviceRepository implements IProjectRepository {
  private baseUrl: string

  constructor(baseUrl: string = '/api/projects') {
    this.baseUrl = baseUrl
  }

  async getAll(): Promise<Project[]> {
    const res = await fetch(this.baseUrl, { credentials: 'include' })
    if (res.status === 401) return []
    if (!res.ok) {
      throw new Error(`Error al obtener proyectos de la nube (${res.status})`)
    }
    const data = (await res.json()) as { projects?: Project[] }
    return data.projects ?? []
  }

  async getById(id: string): Promise<Project | null> {
    const res = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      credentials: 'include',
    })
    if (res.status === 404 || res.status === 401) return null
    if (!res.ok) {
      throw new Error(`Error al obtener el proyecto ${id} (${res.status})`)
    }
    const data = (await res.json()) as { project?: Project | null }
    return data.project ?? null
  }

  async save(project: Project): Promise<void> {
    const res = await fetch(`${this.baseUrl}/${encodeURIComponent(project.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(project),
    })
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(errData.error || `Error al guardar proyecto en la nube (${res.status})`)
    }
  }

  async delete(id: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!res.ok && res.status !== 404) {
      throw new Error(`Error al eliminar proyecto en la nube (${res.status})`)
    }
  }
}
