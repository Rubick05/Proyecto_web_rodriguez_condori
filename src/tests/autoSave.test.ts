import { describe, it, expect, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useProjectController } from '../controllers/useProjectController'
import type { IProjectRepository } from '../models/ports/IProjectRepository'
import type { Project } from '../models/Project'

function crearRepositorioEnMemoria() {
  const guardados: Project[] = []
  const repositorio: IProjectRepository = {
    getAll: vi.fn(async () => []),
    getById: vi.fn(async () => null),
    save: vi.fn(async (proyecto: Project) => {
      guardados.push(proyecto)
    }),
    delete: vi.fn(async () => {}),
  }
  return { repositorio, guardados }
}

describe('useProjectController (Autoguardado)', () => {
  it('debe guardar automáticamente después de un cambio', async () => {
    const { repositorio, guardados } = crearRepositorioEnMemoria()
    const { result } = renderHook(() =>
      useProjectController({ repository: repositorio, autoSaveDelay: 50 }),
    )

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    const guardadosIniciales = guardados.length

    act(() => {
      result.current.updateProjectMeta({ title: 'Título autoguardado' })
    })

    await waitFor(() => expect(guardados.length).toBe(guardadosIniciales + 1))
    expect(guardados.at(-1)?.title).toBe('Título autoguardado')
  })

  it('debe agrupar cambios seguidos en un solo guardado (debounce)', async () => {
    const { repositorio, guardados } = crearRepositorioEnMemoria()
    const { result } = renderHook(() =>
      useProjectController({ repository: repositorio, autoSaveDelay: 50 }),
    )

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    const guardadosIniciales = guardados.length

    act(() => {
      result.current.updateProjectMeta({ title: 'Uno' })
    })
    act(() => {
      result.current.updateProjectMeta({ title: 'Dos' })
    })
    act(() => {
      result.current.updateProjectMeta({ title: 'Tres' })
    })

    await waitFor(() => expect(guardados.length).toBe(guardadosIniciales + 1))
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(guardados.length).toBe(guardadosIniciales + 1)
    expect(guardados.at(-1)?.title).toBe('Tres')
  })

  it('no debe guardar automáticamente si autoSaveDelay no está configurado', async () => {
    const { repositorio, guardados } = crearRepositorioEnMemoria()
    const { result } = renderHook(() => useProjectController({ repository: repositorio }))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    const guardadosIniciales = guardados.length

    act(() => {
      result.current.updateProjectMeta({ title: 'Sin autoguardado' })
    })

    await new Promise(resolve => setTimeout(resolve, 100))
    expect(guardados.length).toBe(guardadosIniciales)
  })
})
