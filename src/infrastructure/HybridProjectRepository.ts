import type { Project } from '../models/Project'
import type { IProjectRepository } from '../models/ports/IProjectRepository'
import { IndexedDbProjectRepository } from './IndexedDbProjectRepository'
import { HttpMicroserviceRepository } from './HttpMicroserviceRepository'

/**
 * Adaptador Híbrido (Offline-First + Cloud Sync con Neon).
 *
 * - Si el usuario NO ha iniciado sesión: opera 100% en IndexedDB local.
 * - Si el usuario INICIÓ sesión: guarda en IndexedDB (instantáneo) y sincroniza en Neon.
 */
export class HybridProjectRepository implements IProjectRepository {
  private localRepo: IProjectRepository
  private remoteRepo: IProjectRepository
  private isAuthenticated: () => boolean

  constructor(
    isAuthenticated: () => boolean,
    localRepo: IProjectRepository = new IndexedDbProjectRepository(),
    remoteRepo: IProjectRepository = new HttpMicroserviceRepository(),
  ) {
    this.isAuthenticated = isAuthenticated
    this.localRepo = localRepo
    this.remoteRepo = remoteRepo
  }

  async getAll(): Promise<Project[]> {
    if (this.isAuthenticated()) {
      try {
        const remoteProjects = await this.remoteRepo.getAll()
        if (remoteProjects.length > 0) {
          // Mantener copia local actualizada para continuidad offline
          await Promise.all(remoteProjects.map((p) => this.localRepo.save(p).catch(() => {})))
          return remoteProjects
        }
      } catch (err) {
        console.warn('[HybridProjectRepository] Fallback a IndexedDB por error remoto:', err)
      }
    }
    return this.localRepo.getAll()
  }

  async getById(id: string): Promise<Project | null> {
    if (this.isAuthenticated()) {
      try {
        const remote = await this.remoteRepo.getById(id)
        if (remote) {
          await this.localRepo.save(remote).catch(() => {})
          return remote
        }
      } catch (err) {
        console.warn('[HybridProjectRepository] Fallback local getById:', err)
      }
    }
    return this.localRepo.getById(id)
  }

  async save(project: Project): Promise<void> {
    await this.localRepo.save(project)
    if (this.isAuthenticated()) {
      await this.remoteRepo.save(project)
    }
  }

  async delete(id: string): Promise<void> {
    await this.localRepo.delete(id)
    if (this.isAuthenticated()) {
      await this.remoteRepo.delete(id)
    }
  }
}
