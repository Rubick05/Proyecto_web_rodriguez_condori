import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useProjectController } from '../controllers/useProjectController'
import { useSlideController } from '../controllers/useSlideController'
import { useAuthController } from '../controllers/useAuthController'
import { usePwaInstall } from '../controllers/usePwaInstall'
import { HybridProjectRepository } from '../infrastructure/HybridProjectRepository'
import { EditorView } from './containers/EditorView'
import { PresentationView } from './containers/PresentationView'
import { HtmlPresentationExporter } from '../infrastructure/HtmlPresentationExporter'
import { JsonProjectExporter } from '../infrastructure/JsonProjectExporter'
import { PdfPresentationExporter } from '../infrastructure/PdfPresentationExporter'
import { downloadResult } from '../utils/fileDownloader'
import { Loader2 } from 'lucide-react'

export const App: React.FC = () => {
  const {
    user,
    isAuthLoading,
    authError,
    authNotice,
    resetTokenFromUrl,
    login,
    register,
    logout,
    resendVerification,
    forgotPassword,
    resetPassword,
    clearAuthError,
    clearAuthNotice,
    clearResetToken,
  } = useAuthController()
  const { canInstall, installApp } = usePwaInstall()
  const userRef = useRef(user)
  userRef.current = user

  const hybridRepository = useMemo(
    () => new HybridProjectRepository(() => Boolean(userRef.current)),
    [],
  )

  const {
    project,
    loadedRevision,
    isLoading,
    isSaving,
    saveProject,
    updateProjectMeta,
    setProject,
    createNewProject,
    loadProject,
    duplicateProject,
    renameProject,
    importProjectFromJson,
  } = useProjectController({
    repository: hybridRepository,
    autoSaveDelay: 1500,
    authReady: !isAuthLoading,
    authKey: user?.id ?? null,
  })

  const {
    slides,
    currentIndex,
    activeSlide,
    goToSlide,
    nextSlide,
    prevSlide,
    addSlide,
    deleteSlide,
    updateActiveSlide,
    reorderSlides,
    setSlides,
  } = useSlideController(project.slides)

  const [isPresentationMode, setIsPresentationMode] = useState<boolean>(false)

  // Sincronizar slides del proyecto cargado al controlador de slides
  useEffect(() => {
    if (loadedRevision > 0 && project.slides && project.slides.length > 0) {
      setSlides(project.slides)
    }
  }, [loadedRevision, setSlides])

  // Sincronizar cambios de slides hacia el proyecto
  useEffect(() => {
    setProject(prev => {
      // Evitar marcar el proyecto como modificado si las diapositivas no cambiaron
      if (prev.slides === slides) return prev
      return {
        ...prev,
        slides,
        updatedAt: new Date().toISOString(),
      }
    })
  }, [slides, setProject])

  // Handlers de exportación y descarga directa
  const handleDownloadPdf = useCallback(async () => {
    const exporter = new PdfPresentationExporter()
    const result = await exporter.export({ ...project, slides })
    downloadResult(result)
  }, [project, slides])

  const handleExportHtml = useCallback(async () => {
    const exporter = new HtmlPresentationExporter()
    const result = await exporter.export({ ...project, slides })
    downloadResult(result)
  }, [project, slides])

  const handleExportJson = useCallback(async () => {
    const exporter = new JsonProjectExporter()
    const result = await exporter.export({ ...project, slides })
    downloadResult(result)
  }, [project, slides])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  // Handler de importación de proyecto completo desde JSON
  const handleImportProject = useCallback(async (jsonString: string) => {
    const imported = await importProjectFromJson(jsonString)
    setSlides(imported.slides)
    goToSlide(0)
  }, [importProjectFromJson, setSlides, goToSlide])

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      const logged = await login(email, password)
      userRef.current = logged
      const updatedAuthor = project.author === 'Autor' ? logged.name : project.author
      if (project.author === 'Autor') {
        updateProjectMeta({ author: logged.name })
      }
      await hybridRepository.save({
        ...project,
        author: updatedAuthor,
        slides,
        updatedAt: new Date().toISOString(),
      })
    },
    [login, project, slides, updateProjectMeta, hybridRepository],
  )

  const handleRegister = useCallback(
    async (name: string, email: string, password: string) => {
      const created = await register(name, email, password)
      userRef.current = created
      const updatedAuthor = project.author === 'Autor' ? created.name : project.author
      if (project.author === 'Autor') {
        updateProjectMeta({ author: created.name })
      }
      await hybridRepository.save({
        ...project,
        author: updatedAuthor,
        slides,
        updatedAt: new Date().toISOString(),
      })
    },
    [register, project, slides, updateProjectMeta, hybridRepository],
  )

  const handleLogout = useCallback(async () => {
    await saveProject({ ...project, slides, updatedAt: new Date().toISOString() })
    userRef.current = null
    await logout()
  }, [saveProject, project, slides, logout])

  const handleLoadAllProjects = useCallback(
    () => hybridRepository.getAll(),
    [hybridRepository],
  )

  const handleSelectProject = useCallback(
    async (id: string) => {
      await loadProject(id)
      goToSlide(0)
    },
    [loadProject, goToSlide],
  )

  const handleCreateNewProject = useCallback(
    async (title?: string) => {
      const created = await createNewProject(title || 'Nueva Presentación', user?.name || 'Autor')
      setSlides(created.slides)
      goToSlide(0)
    },
    [createNewProject, user?.name, setSlides, goToSlide],
  )

  const handleDuplicateProject = useCallback(
    async (source: typeof project) => {
      await duplicateProject(source)
    },
    [duplicateProject],
  )

  const handleRenameProject = useCallback(
    async (id: string, newTitle: string) => {
      await renameProject(id, newTitle)
    },
    [renameProject],
  )

  const handleDeleteProject = useCallback(
    async (id: string) => {
      await hybridRepository.delete(id)
    },
    [hybridRepository],
  )

  // Pantalla de carga mientras se inicializa IndexedDB
  if (isLoading) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-slate-900 text-white gap-3">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <span className="text-sm font-medium text-slate-400">
          Cargando tu espacio de trabajo desde IndexedDB...
        </span>
      </div>
    )
  }

  if (isPresentationMode) {
    return (
      <PresentationView
        project={project}
        slides={slides}
        currentIndex={currentIndex}
        onNextSlide={nextSlide}
        onPrevSlide={prevSlide}
        onExitPresentation={() => setIsPresentationMode(false)}
        onDownloadPdf={handleDownloadPdf}
        onPrint={handlePrint}
      />
    )
  }

  return (
    <EditorView
      project={project}
      slides={slides}
      currentIndex={currentIndex}
      activeSlide={activeSlide}
      onSelectSlide={goToSlide}
      onAddSlide={addSlide}
      onDeleteSlide={deleteSlide}
      onUpdateActiveSlide={updateActiveSlide}
      onReorderSlides={reorderSlides}
      onUpdateProjectMeta={updateProjectMeta}
      onSaveProject={() => saveProject({ ...project, slides })}
      onStartPresentation={() => setIsPresentationMode(true)}
      onExportHtml={handleExportHtml}
      onExportJson={handleExportJson}
      onDownloadPdf={handleDownloadPdf}
      onPrint={handlePrint}
      onImportProject={handleImportProject}
      isSaving={isSaving}
      user={user}
      isAuthLoading={isAuthLoading}
      authError={authError}
      authNotice={authNotice}
      resetTokenFromUrl={resetTokenFromUrl}
      onLogin={handleLogin}
      onRegister={handleRegister}
      onLogout={handleLogout}
      onResendVerification={resendVerification}
      onForgotPassword={forgotPassword}
      onResetPassword={resetPassword}
      onClearAuthError={clearAuthError}
      onClearAuthNotice={clearAuthNotice}
      onClearResetToken={clearResetToken}
      onLoadAllProjects={handleLoadAllProjects}
      onSelectProject={handleSelectProject}
      onCreateNewProject={handleCreateNewProject}
      onDuplicateProject={handleDuplicateProject}
      onRenameProject={handleRenameProject}
      onDeleteProject={handleDeleteProject}
      canInstallPwa={canInstall}
      onInstallPwa={installApp}
    />
  )
}

export default App
