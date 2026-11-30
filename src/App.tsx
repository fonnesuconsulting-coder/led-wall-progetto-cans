import { useEffect, useRef, useState, useCallback } from 'react';
import { CameraPreset, DEFAULT_CONFIG, StructureConfig } from './types/config';
import { SceneManager, ScreenDimensionCallout } from './three/SceneManager';
import { Header } from './components/Header';
import { CameraControls } from './components/CameraControls';
import { DimensionOverlay } from './components/DimensionOverlay';
import { BottomDock } from './components/BottomDock';
import { TechnicalSpecsModal } from './components/TechnicalSpecsModal';
import { SavedProjectsModal } from './components/SavedProjectsModal';
import {
  loadActiveProjectId,
  loadSavedProjects,
  persistActiveProjectId,
  persistCustomProjects,
  SavedProject,
} from './utils/projectStorage';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const sceneManagerRef = useRef<SceneManager | null>(null);

  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => loadSavedProjects());
  const [activeProjectId, setActiveProjectId] = useState<string>(() => loadActiveProjectId());
  const [config, setConfig] = useState<StructureConfig>(() => {
    const initialProjects = loadSavedProjects();
    const initialId = loadActiveProjectId();
    const found = initialProjects.find((p) => p.id === initialId);
    return found ? { ...DEFAULT_CONFIG, ...found.config } : { ...DEFAULT_CONFIG };
  });
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspective');
  const [dimensionCallouts, setDimensionCallouts] = useState<ScreenDimensionCallout[]>([]);
  const [isSpecsModalOpen, setIsSpecsModalOpen] = useState(false);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | undefined>(undefined);
  const [activeNav, setActiveNav] = useState('containers');

  // Initialize Three.js scene once
  useEffect(() => {
    if (!canvasMountRef.current) return;

    const manager = new SceneManager(canvasMountRef.current, config);
    manager.onDimensionsUpdated = (callouts) => {
      setDimensionCallouts(callouts);
    };
    sceneManagerRef.current = manager;

    return () => {
      manager.dispose();
      sceneManagerRef.current = null;
    };
  }, []);

  // Sync configuration updates to 3D scene
  useEffect(() => {
    if (sceneManagerRef.current) {
      sceneManagerRef.current.updateConfig(config);
    }
  }, [config]);

  // Camera preset handler
  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    sceneManagerRef.current?.setCameraPreset(preset);
  }, []);

  // Partial config update helper
  const handleConfigChange = useCallback((updated: Partial<StructureConfig>) => {
    setConfig((prev) => ({ ...prev, ...updated }));
  }, []);

  // Reset to default configuration
  const handleReset = useCallback(() => {
    setConfig({ ...DEFAULT_CONFIG });
    setActiveProjectId('preset-led-arena');
    persistActiveProjectId('preset-led-arena');
    handleSelectPreset('perspective');
  }, [handleSelectPreset]);

  // Saved Projects CRUD handlers
  const handleLoadProject = useCallback(
    (project: SavedProject) => {
      setConfig({ ...DEFAULT_CONFIG, ...project.config });
      setActiveProjectId(project.id);
      persistActiveProjectId(project.id);
      sceneManagerRef.current?.setCameraPreset('perspective');
      setCameraPreset('perspective');
    },
    []
  );

  const handleSaveNewProject = useCallback(
    (name: string, notes: string) => {
      const id = `proj-${Date.now()}`;
      const newProj: SavedProject = {
        id,
        name,
        notes: notes || undefined,
        updatedAt: new Date().toISOString(),
        isBuiltin: false,
        config: { ...config },
      };
      setSavedProjects((prev) => {
        const next = [...prev, newProj];
        persistCustomProjects(next);
        return next;
      });
      setActiveProjectId(id);
      persistActiveProjectId(id);
    },
    [config]
  );

  const handleUpdateActiveProject = useCallback(() => {
    setSavedProjects((prev) => {
      const next = prev.map((p) =>
        p.id === activeProjectId && !p.isBuiltin
          ? { ...p, updatedAt: new Date().toISOString(), config: { ...config } }
          : p
      );
      persistCustomProjects(next);
      return next;
    });
  }, [activeProjectId, config]);

  const handleDuplicateProject = useCallback((project: SavedProject) => {
    const id = `proj-${Date.now()}`;
    const copyProj: SavedProject = {
      id,
      name: `${project.name} (Copia)`,
      notes: project.notes,
      updatedAt: new Date().toISOString(),
      isBuiltin: false,
      config: { ...DEFAULT_CONFIG, ...project.config },
    };
    setSavedProjects((prev) => {
      const next = [...prev, copyProj];
      persistCustomProjects(next);
      return next;
    });
  }, []);

  const handleDeleteProject = useCallback(
    (id: string) => {
      setSavedProjects((prev) => {
        const next = prev.filter((p) => p.id !== id || p.isBuiltin);
        persistCustomProjects(next);
        return next;
      });
      if (activeProjectId === id) {
        setActiveProjectId('preset-led-arena');
        persistActiveProjectId('preset-led-arena');
      }
    },
    [activeProjectId]
  );

  const handleImportProject = useCallback(
    (name: string, importedConfig: StructureConfig) => {
      const id = `proj-${Date.now()}`;
      const newProj: SavedProject = {
        id,
        name,
        notes: 'Progetto importato da JSON',
        updatedAt: new Date().toISOString(),
        isBuiltin: false,
        config: { ...DEFAULT_CONFIG, ...importedConfig },
      };
      setSavedProjects((prev) => {
        const next = [...prev, newProj];
        persistCustomProjects(next);
        return next;
      });
      setConfig({ ...DEFAULT_CONFIG, ...importedConfig });
      setActiveProjectId(id);
      persistActiveProjectId(id);
    },
    []
  );

  // Snapshot capture
  const handleTakeSnapshot = useCallback(() => {
    if (sceneManagerRef.current) {
      const dataUrl = sceneManagerRef.current.captureScreenshot();
      setSnapshotUrl(dataUrl);
      setIsSpecsModalOpen(true);
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        setIsSpecsModalOpen(false);
        setIsProjectsModalOpen(false);
      } else if (e.key === '1') {
        handleSelectPreset('perspective');
      } else if (e.key === '2') {
        handleSelectPreset('containers_view');
      } else if (e.key === '3') {
        handleSelectPreset('terrace');
      } else if (e.key === '4') {
        handleSelectPreset('top');
      } else if (e.key === '5') {
        handleSelectPreset('front');
      } else if (e.key === '6') {
        handleSelectPreset('tower_detail');
      } else if (e.key === ' ') {
        e.preventDefault();
        handleConfigChange({ autoRotate: !config.autoRotate });
      } else if (e.key === 'e' || e.key === 'E') {
        handleConfigChange({
          explodedProgress: config.explodedProgress > 0 ? 0 : 0.8,
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [config.autoRotate, config.explodedProgress, handleConfigChange, handleSelectPreset]);

  // Navigation click routing to dock tabs
  const handleNavSelect = (nav: string) => {
    setActiveNav(nav);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 select-none">
      {/* 3D WebGL Canvas Mounting Container (Isolated ref container per SKILL.md) */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing outline-none"
      />

      {/* 3D Dimensional Dimension Callout Overlay */}
      <DimensionOverlay
        callouts={dimensionCallouts}
        showDimensions={config.showDimensions}
      />

      {/* Top Bar (adheres to Top Bar Contract) */}
      <Header
        activeNav={activeNav}
        setActiveNav={handleNavSelect}
        onOpenSpecs={() => setIsSpecsModalOpen(true)}
        onOpenProjects={() => setIsProjectsModalOpen(true)}
        savedProjectsCount={savedProjects.length}
        onTakeSnapshot={handleTakeSnapshot}
        centerMode={config.centerMode}
        containerCount={config.containerCount}
        containerWidth={config.containerWidth}
        barCounterLength={config.barCounterLength}
        barCounterPlacement={config.barCounterPlacement}
      />

      {/* Camera Presets & Orbit Toolbar */}
      <CameraControls
        currentPreset={cameraPreset}
        onSelectPreset={handleSelectPreset}
        autoRotate={config.autoRotate}
        onToggleAutoRotate={() => handleConfigChange({ autoRotate: !config.autoRotate })}
        centerMode={config.centerMode}
        barCounterLength={config.barCounterLength}
        containerCount={config.containerCount}
      />

      {/* Central 3D Viewport is 100% Unobstructed */}

      {/* Discreet 3D Viewport Navigation Guide (Bottom Right) */}
      <div className="absolute bottom-6 right-6 z-20 hidden lg:flex items-center gap-3 px-3 py-1.5 bg-slate-900/70 border border-slate-800/60 rounded-xl text-[11px] text-slate-400 backdrop-blur-sm pointer-events-none">
        <span>Ruota: Click + Trascina</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span>Sposta: Tasto Destro</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span>Zoom: Rotellina</span>
      </div>

      {/* Unified Collapsible Bottom Dock (Consolidating all controls) */}
      <BottomDock
        config={config}
        onChange={handleConfigChange}
        onReset={handleReset}
        onOpenProjects={() => setIsProjectsModalOpen(true)}
        activeTab={
          activeNav === 'containers'
            ? 'containers'
            : activeNav === 'bars'
            ? 'bars'
            : activeNav === 'terrace'
            ? 'terrace'
            : activeNav === 'structure'
            ? 'dimensions'
            : activeNav === 'towers'
            ? 'towers'
            : activeNav === 'environment'
            ? 'environment'
            : undefined
        }
        onSelectTab={(tab) => {
          if (tab === 'containers') setActiveNav('containers');
          else if (tab === 'bars') setActiveNav('bars');
          else if (tab === 'terrace') setActiveNav('terrace');
          else if (tab === 'dimensions') setActiveNav('structure');
          else if (tab === 'towers') setActiveNav('towers');
          else if (tab === 'environment') setActiveNav('environment');
        }}
      />

      {/* Technical Specifications & BOM Modal */}
      <TechnicalSpecsModal
        isOpen={isSpecsModalOpen}
        onClose={() => setIsSpecsModalOpen(false)}
        config={config}
        snapshotUrl={snapshotUrl}
      />

      {/* Saved Projects Manager Modal */}
      <SavedProjectsModal
        isOpen={isProjectsModalOpen}
        onClose={() => setIsProjectsModalOpen(false)}
        projects={savedProjects}
        activeProjectId={activeProjectId}
        currentConfig={config}
        onLoadProject={handleLoadProject}
        onSaveNewProject={handleSaveNewProject}
        onUpdateActiveProject={handleUpdateActiveProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onImportProject={handleImportProject}
      />
    </div>
  );
}
