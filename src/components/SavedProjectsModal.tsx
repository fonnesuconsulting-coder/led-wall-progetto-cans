import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_CONFIG, StructureConfig } from '../types/config';
import { SavedProject } from '../utils/projectStorage';

interface SavedProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: SavedProject[];
  activeProjectId: string;
  currentConfig: StructureConfig;
  onLoadProject: (project: SavedProject) => void;
  onSaveNewProject: (name: string, notes: string) => void;
  onUpdateActiveProject: () => void;
  onDuplicateProject: (project: SavedProject) => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (name: string, config: StructureConfig) => void;
}

export const SavedProjectsModal: React.FC<SavedProjectsModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  currentConfig,
  onLoadProject,
  onSaveNewProject,
  onUpdateActiveProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProject,
}) => {
  const [newName, setNewName] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [justSavedMsg, setJustSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const canOverwriteActive = Boolean(activeProject && !activeProject.isBuiltin);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onSaveNewProject(trimmed, newNotes.trim());
    setNewName('');
    setNewNotes('');
    setJustSavedMsg(`Progetto "${trimmed}" salvato!`);
    setTimeout(() => setJustSavedMsg(null), 2500);
  };

  const handleOverwrite = () => {
    if (!canOverwriteActive || !activeProject) return;
    onUpdateActiveProject();
    setJustSavedMsg(`"${activeProject.name}" aggiornato!`);
    setTimeout(() => setJustSavedMsg(null), 2500);
  };

  const handleExportProject = (project: SavedProject) => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            name: project.name,
            notes: project.notes,
            exportedAt: new Date().toISOString(),
            config: project.config,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    a.href = url;
    a.download = `${safeSlug || 'progetto_struktura'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const candidateConfig = parsed.config || (parsed.totalWidth ? parsed : null);
        if (!candidateConfig || typeof candidateConfig.totalWidth !== 'number') {
          setImportError('File JSON non valido: configurazione Struktura non trovata.');
          return;
        }
        const importedName =
          typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim()
            : file.name.replace(/\.json$/i, '');
        onImportProject(importedName, { ...DEFAULT_CONFIG, ...candidateConfig });
        setJustSavedMsg(`Progetto "${importedName}" importato!`);
        setTimeout(() => setJustSavedMsg(null), 2500);
      } catch {
        setImportError('Impossibile leggere il file JSON selezionato.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('it-IT', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-500/10 text-sky-400 rounded-lg">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Progetti Salvati nell&apos;App
              </h2>
              <p className="text-xs text-slate-400">
                Salva, confronta e richiama più varianti del padiglione in qualsiasi momento
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Save Current State Form */}
          <form
            onSubmit={handleSaveSubmit}
            className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white flex items-center gap-2">
                <Save className="w-4 h-4 text-sky-400" />
                <span>Salva Configurazione Attuale</span>
              </div>
              <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                {currentConfig.centerMode === 'led_wall_arena'
                  ? `LED Wall ${currentConfig.ledWallWidth.toFixed(1)}×${currentConfig.ledWallHeight.toFixed(0)}m · 2 Playseat + 2 Pulsantiere`
                  : `${currentConfig.containerCount} Container · ${currentConfig.stairSides === 'two_sides' ? '2 Scale' : '1 Scala'}`}{' '}
                · {currentConfig.totalWidth.toFixed(1)}×{currentConfig.totalWidth.toFixed(1)}m · Bar {currentConfig.barCounterLength.toFixed(0)}m
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome progetto (es. Evento Milano 2 Container)"
                maxLength={50}
                className="px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Note opzionali (es. Finitura specchio, notte LED)"
                maxLength={100}
                className="px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={!newName.trim()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Salva come Nuovo Progetto</span>
                </button>

                {canOverwriteActive && (
                  <button
                    type="button"
                    onClick={handleOverwrite}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Aggiorna &quot;{activeProject?.name}&quot;</span>
                  </button>
                )}
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Importa JSON</span>
                </button>
              </div>
            </div>

            {justSavedMsg && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>{justSavedMsg}</span>
              </div>
            )}
            {importError && <div className="text-xs text-rose-400">{importError}</div>}
          </form>

          {/* Saved Projects List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span className="font-semibold text-slate-300">
                Elenco Progetti ({projects.length})
              </span>
              <span>Salvati localmente nel browser</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {projects.map((proj) => {
                const isActive = proj.id === activeProjectId;
                const c = proj.config;
                const stairText =
                  c.stairSides === 'two_sides'
                    ? '2 Scale'
                    : c.stairSides === 'one_side_west'
                    ? '1 Scala Ovest'
                    : '1 Scala Est';

                return (
                  <div
                    key={proj.id}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-sky-500/10 border-sky-400/60 shadow-sm'
                        : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {proj.name}
                        </span>
                        {proj.isBuiltin ? (
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300 rounded font-mono">
                            Predefinito
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded font-mono">
                            Personale
                          </span>
                        )}
                        {isActive && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-sky-400/20 text-sky-300 border border-sky-400/40 rounded font-mono">
                            Attivo
                          </span>
                        )}
                      </div>

                      {proj.notes && (
                        <p className="text-xs text-slate-400 line-clamp-2">{proj.notes}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 pt-0.5">
                        {c.centerMode === 'led_wall_arena' ? (
                          <>
                            <span className="text-sky-300">
                              LED Wall {(c.ledWallWidth || 2.5).toFixed(1)}×{(c.ledWallHeight || 5.0).toFixed(0)}m
                            </span>
                            <span>·</span>
                            <span className="text-emerald-300">2 Playseat + 2 Pulsantiere</span>
                          </>
                        ) : (
                          <>
                            <span className="text-sky-300">{c.containerCount} Container</span>
                            <span>·</span>
                            <span className="text-emerald-300">{stairText}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>{c.totalWidth.toFixed(1)}×{c.totalWidth.toFixed(1)}m</span>
                        <span>·</span>
                        <span className="text-amber-300">
                          {c.barCounterPlacement === 'front_and_back' ? '2 Bar' : c.barCounterPlacement === 'front_only' ? '1 Bar' : '4 Bar'} {c.barCounterLength.toFixed(0)}m
                        </span>
                        {!proj.isBuiltin && (
                          <>
                            <span>·</span>
                            <span className="text-slate-500">{formatDate(proj.updatedAt)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadProject(proj);
                          onClose();
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                            : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                        }`}
                      >
                        {isActive ? 'Ricarica' : 'Apri'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDuplicateProject(proj)}
                        title="Duplica come progetto personale"
                        className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportProject(proj)}
                        title="Esporta configurazione JSON"
                        className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      {!proj.isBuiltin && (
                        <button
                          type="button"
                          onClick={() => onDeleteProject(proj.id)}
                          title="Elimina progetto"
                          className="p-1.5 text-rose-400 hover:text-rose-300 bg-slate-800 hover:bg-rose-500/15 border border-slate-700 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 text-xs text-slate-400">
          <span>I progetti personali vengono salvati automaticamente in locale nel browser.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
};
