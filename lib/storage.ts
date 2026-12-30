import { DEFAULT_SETTINGS, generateId } from './domino-constants';
import type {
  AppSettings,
  FavoriteTeam,
  Match,
  PersistedBackup,
  RoundSummary,
  ScoreEvent,
  TeamColorKey,
  TeamState,
  AppView,
} from './types';

export interface NewMatchDraftTeam {
  id: string;
  name: string;
  color: TeamColorKey;
}

export const STORAGE_KEYS = {
  settings: 'domino_placar_settings_v1',
  matches: 'domino_placar_matches_v1',
  favorites: 'domino_placar_favorites_v1',
  activeMatchId: 'domino_placar_active_match_v1',
  view: 'domino_placar_view_v1',
  newMatchDraft: 'domino_placar_new_match_draft_v1',
} as const;

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Safely migrates legacy two-team (`teamA`/`teamB`) matches stored in localStorage
 * to the multi-team (`teams[]`) schema so existing user records remain intact.
 */
function normalizeMatch(raw: unknown): Match | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (Array.isArray(obj.teams) && obj.teams.length > 0) {
    const m = obj as unknown as Match;
    const rawQuick = m.config?.quickPointValues;
    const isOldFourPreset =
      Array.isArray(rawQuick) &&
      rawQuick.length === 4 &&
      rawQuick[0] === 1 &&
      rawQuick[1] === 2 &&
      rawQuick[2] === 3 &&
      rawQuick[3] === 4;
    const existingIds = new Set(m.teams.map((t) => t.id));
    const activeTeamIds: string[] = [];
    if (Array.isArray(m.activeTeamIds)) {
      for (const id of m.activeTeamIds) {
        if (existingIds.has(id) && !activeTeamIds.includes(id) && activeTeamIds.length < 2) {
          activeTeamIds.push(id);
        }
      }
    }
    for (const t of m.teams) {
      if (activeTeamIds.length >= 2) break;
      if (!activeTeamIds.includes(t.id)) activeTeamIds.push(t.id);
    }
    const activeSet = new Set(activeTeamIds);
    const queueTeamIds: string[] = [];
    if (Array.isArray(m.queueTeamIds)) {
      for (const id of m.queueTeamIds) {
        if (existingIds.has(id) && !activeSet.has(id) && !queueTeamIds.includes(id)) {
          queueTeamIds.push(id);
        }
      }
    }
    for (const t of m.teams) {
      if (!activeSet.has(t.id) && !queueTeamIds.includes(t.id)) {
        queueTeamIds.push(t.id);
      }
    }

    return {
      ...m,
      activeTeamIds,
      queueTeamIds,
      config: {
        ...m.config,
        pointsPerGato:
          typeof m.config?.pointsPerGato === 'number' && m.config.pointsPerGato > 0
            ? m.config.pointsPerGato
            : 4,
        gatoWinThreshold:
          m.status === 'in_progress'
            ? 0
            : typeof m.config?.gatoWinThreshold === 'number'
              ? m.config.gatoWinThreshold
              : 0,
        quickPointValues:
          m.status === 'in_progress' && isOldFourPreset
            ? DEFAULT_SETTINGS.quickPointValues
            : rawQuick,
      },
    };
  }

  // Legacy migration from teamA/teamB schema
  const legacyA = obj.teamA as
    | { name?: string; color?: TeamState['color']; points?: number; gatos?: number }
    | undefined;
  const legacyB = obj.teamB as
    | { name?: string; color?: TeamState['color']; points?: number; gatos?: number }
    | undefined;

  if (!legacyA || !legacyB) return null;

  const teamA: TeamState = {
    id: 'team-a',
    name: legacyA.name || 'Equipe A',
    color: legacyA.color || 'emerald',
    points: Number(legacyA.points) || 0,
    gatos: Number(legacyA.gatos) || 0,
  };
  const teamB: TeamState = {
    id: 'team-b',
    name: legacyB.name || 'Equipe B',
    color: legacyB.color || 'ink',
    points: Number(legacyB.points) || 0,
    gatos: Number(legacyB.gatos) || 0,
  };

  const legacyWinner = obj.winner as 'A' | 'B' | 'tie' | undefined;
  const winnerIds =
    legacyWinner === 'A'
      ? [teamA.id]
      : legacyWinner === 'B'
        ? [teamB.id]
        : legacyWinner === 'tie'
          ? [teamA.id, teamB.id]
          : undefined;

  const rawEvents = Array.isArray(obj.events) ? obj.events : [];
  const events: ScoreEvent[] = rawEvents.map((e: Record<string, unknown>) => ({
    id: typeof e.id === 'string' ? e.id : generateId(),
    timestamp:
      typeof e.timestamp === 'string' ? e.timestamp : new Date().toISOString(),
    round: Number(e.round) || 1,
    teamId: e.teamSide === 'B' ? teamB.id : teamA.id,
    type: e.type === 'gato' ? 'gato' : 'points',
    delta: Number(e.delta) || 0,
    bonusPointsDelta:
      typeof e.bonusPointsDelta === 'number' ? e.bonusPointsDelta : undefined,
    bonusTargetIds:
      e.bonusTargetSide === 'A'
        ? [teamA.id]
        : e.bonusTargetSide === 'B'
          ? [teamB.id]
          : undefined,
    label: typeof e.label === 'string' ? e.label : '',
  }));

  const rawRounds = Array.isArray(obj.rounds) ? obj.rounds : [];
  const rounds: RoundSummary[] = rawRounds.map((r: Record<string, unknown>) => ({
    number: Number(r.number) || 1,
    closedAt:
      typeof r.closedAt === 'string' ? r.closedAt : new Date().toISOString(),
    note: typeof r.note === 'string' ? r.note : undefined,
    teams: [
      {
        teamId: teamA.id,
        name: teamA.name,
        points: Number(r.teamAPoints) || 0,
        gatos: Number(r.teamAGatos) || 0,
        deltaPoints: Number(r.deltaA) || 0,
        deltaGatos: Number(r.deltaGatosA) || 0,
      },
      {
        teamId: teamB.id,
        name: teamB.name,
        points: Number(r.teamBPoints) || 0,
        gatos: Number(r.teamBGatos) || 0,
        deltaPoints: Number(r.deltaB) || 0,
        deltaGatos: Number(r.deltaGatosB) || 0,
      },
    ],
  }));

  const cfg = (obj.config || {}) as Record<string, unknown>;
  return {
    id: typeof obj.id === 'string' ? obj.id : generateId(),
    status: obj.status === 'finished' ? 'finished' : 'in_progress',
    createdAt:
      typeof obj.createdAt === 'string'
        ? obj.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof obj.updatedAt === 'string'
        ? obj.updatedAt
        : new Date().toISOString(),
    finishedAt: typeof obj.finishedAt === 'string' ? obj.finishedAt : undefined,
    winnerIds,
    winReason: typeof obj.winReason === 'string' ? obj.winReason : undefined,
    config: {
      targetScore: Number(cfg.targetScore) || DEFAULT_SETTINGS.defaultTargetScore,
      maxRounds: Number(cfg.maxRounds) || 0,
      gatoRuleMode:
        cfg.gatoRuleMode === 'points_to_gato' ||
        cfg.gatoRuleMode === 'bonus_points' ||
        cfg.gatoRuleMode === 'auto_win' ||
        cfg.gatoRuleMode === 'separate'
          ? cfg.gatoRuleMode
          : 'points_to_gato',
      pointsPerGato: Number(cfg.pointsPerGato) || 4,
      gatoPointsValue: Number(cfg.gatoPointsValue) || 4,
      gatoAppliesTo: cfg.gatoAppliesTo === 'opponent' ? 'opponent' : 'self',
      gatoWinThreshold: Number(cfg.gatoWinThreshold) || 0,
      quickPointValues: Array.isArray(cfg.quickPointValues)
        ? (cfg.quickPointValues as number[]).filter((n) => Number.isFinite(n) && n > 0)
        : DEFAULT_SETTINGS.quickPointValues,
    },
    teams: [teamA, teamB],
    currentRound: Number(obj.currentRound) || 1,
    events,
    rounds,
    roundStartSnapshots: {
      [teamA.id]: {
        points: Number(obj.roundStartA) || 0,
        gatos: Number(obj.roundStartGatosA) || 0,
      },
      [teamB.id]: {
        points: Number(obj.roundStartB) || 0,
        gatos: Number(obj.roundStartGatosB) || 0,
      },
    },
  };
}

function normalizeFavorite(raw: unknown): FavoriteTeam | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  return {
    id: typeof obj.id === 'string' ? obj.id : generateId(),
    name: obj.name.trim(),
    color: (obj.color as FavoriteTeam['color']) || 'emerald',
    createdAt:
      typeof obj.createdAt === 'string'
        ? obj.createdAt
        : new Date().toISOString(),
  };
}

export function loadSettings(): AppSettings {
  if (!canUseStorage()) return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const needsRuleUpgrade = (parsed.ruleVersion ?? 1) < 4;
    const needsNoGatoLimit = (parsed.ruleVersion ?? 1) < 5;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      defaultGatoRuleMode: needsRuleUpgrade
        ? 'points_to_gato'
        : parsed.defaultGatoRuleMode || 'points_to_gato',
      defaultPointsPerGato:
        typeof parsed.defaultPointsPerGato === 'number' &&
        parsed.defaultPointsPerGato > 0
          ? parsed.defaultPointsPerGato
          : 4,
      defaultGatoWinThreshold: needsNoGatoLimit
        ? 0
        : typeof parsed.defaultGatoWinThreshold === 'number'
          ? parsed.defaultGatoWinThreshold
          : 0,
      defaultTargetScore: needsRuleUpgrade
        ? 20
        : parsed.defaultTargetScore || DEFAULT_SETTINGS.defaultTargetScore,
      quickPointValues: needsRuleUpgrade
        ? DEFAULT_SETTINGS.quickPointValues
        : Array.isArray(parsed.quickPointValues) &&
            parsed.quickPointValues.length > 0
          ? parsed.quickPointValues
              .filter((n) => Number.isFinite(n) && n > 0)
              .slice(0, 6)
          : DEFAULT_SETTINGS.quickPointValues,
      ruleVersion: 5,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Limite de armazenamento excedido ou indisponível
  }
}

export function loadMatches(): Match[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.matches);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeMatch(item))
      .filter((item): item is Match => item !== null);
  } catch {
    return [];
  }
}

export function saveMatches(matches: Match[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.matches, JSON.stringify(matches));
  } catch {
    // Limite de armazenamento excedido ou indisponível
  }
}

export function loadFavorites(): FavoriteTeam[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.favorites);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeFavorite(item))
      .filter((item): item is FavoriteTeam => item !== null);
  } catch {
    return [];
  }
}

export function saveFavorites(favorites: FavoriteTeam[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  } catch {
    // Limite de armazenamento excedido ou indisponível
  }
}

export function loadActiveMatchId(): string | null {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.activeMatchId);
  } catch {
    return null;
  }
}

export function saveActiveMatchId(id: string | null): void {
  if (!canUseStorage()) return;
  try {
    if (id) {
      window.localStorage.setItem(STORAGE_KEYS.activeMatchId, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.activeMatchId);
    }
  } catch {
    // Ignorar falha
  }
}

const VALID_VIEWS: ReadonlySet<AppView> = new Set<AppView>([
  'home',
  'new-match',
  'scoreboard',
  'history',
  'stats',
  'settings',
]);

export function loadActiveView(): AppView | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.view);
    if (raw && VALID_VIEWS.has(raw as AppView)) {
      return raw as AppView;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveActiveView(view: AppView): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.view, view);
  } catch {
    // Ignorar falha
  }
}

export function loadNewMatchDraft(): NewMatchDraftTeam[] | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.newMatchDraft);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length < 2) return null;
    const valid = parsed.filter(
      (item): item is NewMatchDraftTeam =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.color === 'string'
    );
    return valid.length >= 2 ? valid : null;
  } catch {
    return null;
  }
}

export function saveNewMatchDraft(teams: NewMatchDraftTeam[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.newMatchDraft, JSON.stringify(teams));
  } catch {
    // Ignorar falha
  }
}

export function clearNewMatchDraft(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.newMatchDraft);
  } catch {
    // Ignorar falha
  }
}

export function clearAllLocalData(): void {
  if (!canUseStorage()) return;
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // Ignorar falha
  }
}

export function exportBackupJson(payload: Omit<PersistedBackup, 'version' | 'exportedAt'>): void {
  if (typeof window === 'undefined') return;
  const backup: PersistedBackup = {
    version: 2,
    exportedAt: new Date().toISOString(),
    ...payload,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `domino-placar-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): PersistedBackup | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<PersistedBackup>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.matches) ||
      !Array.isArray(parsed.favoriteTeams) ||
      !parsed.settings ||
      typeof parsed.settings !== 'object'
    ) {
      return null;
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 2,
      exportedAt:
        typeof parsed.exportedAt === 'string'
          ? parsed.exportedAt
          : new Date().toISOString(),
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
      },
      matches: parsed.matches
        .map((m) => normalizeMatch(m))
        .filter((m): m is Match => m !== null),
      favoriteTeams: parsed.favoriteTeams
        .map((f) => normalizeFavorite(f))
        .filter((f): f is FavoriteTeam => f !== null),
      activeMatchId:
        typeof parsed.activeMatchId === 'string' ? parsed.activeMatchId : null,
    };
  } catch {
    return null;
  }
}
