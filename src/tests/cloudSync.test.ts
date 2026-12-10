import { describe, it, expect, vi, beforeEach } from 'vitest'
import { HybridProjectRepository } from '../infrastructure/HybridProjectRepository'
import { HttpAuthService } from '../infrastructure/HttpAuthService'
import { createDefaultProject } from '../models/Project'
import type { IProjectRepository } from '../models/ports/IProjectRepository'

describe('Cloud Sync & Auth Adapters', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('HybridProjectRepository usa solo el repositorio local cuando NO hay sesión', async () => {
    const sample = createDefaultProject('Local Only', 'Jose')
    const localRepo: IProjectRepository = {
      getAll: vi.fn().mockResolvedValue([sample]),
      getById: vi.fn().mockResolvedValue(sample),
      save: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }
    const remoteRepo: IProjectRepository = {
      getAll: vi.fn().mockResolvedValue([]),
      getById: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }

    const hybrid = new HybridProjectRepository(() => false, localRepo, remoteRepo)
    await hybrid.save(sample)
    const all = await hybrid.getAll()

    expect(localRepo.save).toHaveBeenCalledWith(sample)
    expect(remoteRepo.save).not.toHaveBeenCalled()
    expect(remoteRepo.getAll).not.toHaveBeenCalled()
    expect(all).toHaveLength(1)
  })

  it('HybridProjectRepository sincroniza con Neon (remoto) cuando SÍ hay sesión', async () => {
    const sample = createDefaultProject('Cloud Project', 'Jose')
    const localRepo: IProjectRepository = {
      getAll: vi.fn().mockResolvedValue([]),
      getById: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }
    const remoteRepo: IProjectRepository = {
      getAll: vi.fn().mockResolvedValue([sample]),
      getById: vi.fn().mockResolvedValue(sample),
      save: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }

    const hybrid = new HybridProjectRepository(() => true, localRepo, remoteRepo)
    await hybrid.save(sample)
    const all = await hybrid.getAll()

    expect(localRepo.save).toHaveBeenCalledWith(sample)
    expect(remoteRepo.save).toHaveBeenCalledWith(sample)
    expect(all[0].title).toBe('Cloud Project')
  })

  it('HttpAuthService envía login y devuelve el usuario autenticado', async () => {
    const mockUser = {
      id: 'user-1',
      email: 'josemiguelrodriguezpenia@gmail.com',
      name: 'Jose Miguel',
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ user: mockUser }),
      }),
    )

    const auth = new HttpAuthService()
    const user = await auth.login('josemiguelrodriguezpenia@gmail.com', 'secreto123')

    expect(user.email).toBe('josemiguelrodriguezpenia@gmail.com')
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    )
  })
})
