import { DEFAULT_CONFIG, StructureConfig } from '../types/config';

export interface SavedProject {
  id: string;
  name: string;
  notes?: string;
  updatedAt: string;
  isBuiltin?: boolean;
  config: StructureConfig;
}

const STORAGE_KEY = 'struktura3d_saved_projects_v2';
const ACTIVE_ID_KEY = 'struktura3d_active_project_id_v2';

export const BUILTIN_PROJECTS: SavedProject[] = [
  {
    id: 'preset-led-arena',
    name: 'Torre LED Wall 4 Lati (2 Bar · 2 Playseat · 2 Pulsantiere)',
    notes: 'Torre LED Wall 2.5×5m al centro, 2 banchi bar (Nord/Sud), 2 simulatori Playseat (Est) e 2 basi per pulsantiera bizz 50×50cm H1m (Ovest).',
    updatedAt: '2026-11-29T09:30:00.000Z',
    isBuiltin: true,
    config: {
      ...DEFAULT_CONFIG,
      centerMode: 'led_wall_arena',
      showContainers: false,
      showGamingZones: true,
      ledWallWidth: 2.5,
      ledWallHeight: 5.0,
      ledProjectionMode: 'split_gaming',
      totalWidth: 10.0,
      barCounterLength: 6.0,
      barCounterPlacement: 'front_and_back',
    },
  },
  {
    id: 'preset-ridotta-2c',
    name: 'Versione Ridotta (2 Container · 1 Scala)',
    notes: '2 container + 2 terrazze (6.06×4.88m), 1 scala laterale Est, base 11.5×11.5m e banchi bar 7m sui 4 lati.',
    updatedAt: '2026-11-29T08:16:00.000Z',
    isBuiltin: true,
    config: {
      ...DEFAULT_CONFIG,
      centerMode: 'containers',
      showContainers: true,
      showGamingZones: false,
      containerCount: 2,
      containerWidth: 4.876,
      stairSides: 'one_side_east',
      totalWidth: 11.5,
      barCounterLength: 7.0,
      barCounterPlacement: 'four_sides',
    },
  },
  {
    id: 'preset-estesa-3c',
    name: 'Versione Estesa (3 Container · 2 Scale)',
    notes: '3 container + 3 terrazze (6.06×7.31m), 2 scale laterali, base 14×14m e banchi bar 10m sui 4 lati.',
    updatedAt: '2026-11-25T08:25:00.000Z',
    isBuiltin: true,
    config: {
      ...DEFAULT_CONFIG,
      centerMode: 'containers',
      showContainers: true,
      showGamingZones: false,
      containerCount: 3,
      containerWidth: 7.314,
      stairSides: 'two_sides',
      totalWidth: 14.0,
      barCounterLength: 10.0,
      barCounterPlacement: 'four_sides',
    },
  },
];

export function loadSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Also migrate any custom projects from v1 if present
      const legacyRaw = localStorage.getItem('struktura3d_saved_projects_v1');
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed)) {
          const migrated = legacyParsed
            .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.config && !p.isBuiltin)
            .map((p) => ({ ...p, config: { ...DEFAULT_CONFIG, ...p.config } }));
          return [...BUILTIN_PROJECTS, ...migrated];
        }
      }
      return [...BUILTIN_PROJECTS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...BUILTIN_PROJECTS];
    }
    const customProjects: SavedProject[] = parsed
      .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.config && !p.isBuiltin)
      .map((p) => ({
        ...p,
        config: { ...DEFAULT_CONFIG, ...p.config },
      }));
    return [...BUILTIN_PROJECTS, ...customProjects];
  } catch {
    return [...BUILTIN_PROJECTS];
  }
}

export function persistCustomProjects(projects: SavedProject[]): void {
  try {
    const customOnly = projects.filter((p) => !p.isBuiltin);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveProjectId(): string {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY) || 'preset-led-arena';
  } catch {
    return 'preset-led-arena';
  }
}

export function persistActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // Ignore storage errors
  }
}
