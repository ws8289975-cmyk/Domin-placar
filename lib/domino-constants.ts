import type {
  AppSettings,
  GatoRuleMode,
  Match,
  TeamAggregateStat,
  TeamColorKey,
  TeamColorPreset,
  TeamState,
} from './types';

export const TEAM_COLORS: Record<TeamColorKey, TeamColorPreset> = {
  emerald: {
    key: 'emerald',
    label: 'Verde Mesa',
    swatch: '#15803D',
    textLight: 'text-[#15803D]',
    textDark: 'dark:text-[#4ADE80]',
    softBg: 'bg-[#15803D]/8',
    softBgDark: 'dark:bg-[#22C55E]/12',
    ring: 'ring-[#15803D]/25 dark:ring-[#22C55E]/30',
    buttonBg: 'bg-[#15803D] dark:bg-[#16A34A]',
    buttonHover: 'hover:bg-[#166534] dark:hover:bg-[#15803D]',
    buttonText: 'text-white',
    barHex: '#16A34A',
  },
  ink: {
    key: 'ink',
    label: 'Preto Clássico',
    swatch: '#18181B',
    textLight: 'text-[#18181B]',
    textDark: 'dark:text-[#F4F5F4]',
    softBg: 'bg-[#18181B]/7',
    softBgDark: 'dark:bg-white/10',
    ring: 'ring-[#18181B]/20 dark:ring-white/25',
    buttonBg: 'bg-[#18181B] dark:bg-[#F4F5F4]',
    buttonHover: 'hover:bg-[#27272A] dark:hover:bg-white',
    buttonText: 'text-white dark:text-[#111312]',
    barHex: '#3F3F46',
  },
  blue: {
    key: 'blue',
    label: 'Azul Royal',
    swatch: '#1D4ED8',
    textLight: 'text-[#1D4ED8]',
    textDark: 'dark:text-[#60A5FA]',
    softBg: 'bg-[#1D4ED8]/8',
    softBgDark: 'dark:bg-[#3B82F6]/12',
    ring: 'ring-[#1D4ED8]/25',
    buttonBg: 'bg-[#1D4ED8] dark:bg-[#2563EB]',
    buttonHover: 'hover:bg-[#1E40AF] dark:hover:bg-[#1D4ED8]',
    buttonText: 'text-white',
    barHex: '#2563EB',
  },
  amber: {
    key: 'amber',
    label: 'Âmbar',
    swatch: '#B45309',
    textLight: 'text-[#B45309]',
    textDark: 'dark:text-[#FBBF24]',
    softBg: 'bg-[#B45309]/8',
    softBgDark: 'dark:bg-[#F59E0B]/12',
    ring: 'ring-[#B45309]/25',
    buttonBg: 'bg-[#B45309] dark:bg-[#D97706]',
    buttonHover: 'hover:bg-[#92400E] dark:hover:bg-[#B45309]',
    buttonText: 'text-white',
    barHex: '#D97706',
  },
  crimson: {
    key: 'crimson',
    label: 'Carmim',
    swatch: '#B91C1C',
    textLight: 'text-[#B91C1C]',
    textDark: 'dark:text-[#F87171]',
    softBg: 'bg-[#B91C1C]/8',
    softBgDark: 'dark:bg-[#EF4444]/12',
    ring: 'ring-[#B91C1C]/25',
    buttonBg: 'bg-[#B91C1C] dark:bg-[#DC2626]',
    buttonHover: 'hover:bg-[#991B1B] dark:hover:bg-[#B91C1C]',
    buttonText: 'text-white',
    barHex: '#DC2626',
  },
  teal: {
    key: 'teal',
    label: 'Petróleo',
    swatch: '#0F766E',
    textLight: 'text-[#0F766E]',
    textDark: 'dark:text-[#2DD4BF]',
    softBg: 'bg-[#0F766E]/8',
    softBgDark: 'dark:bg-[#14B8A6]/12',
    ring: 'ring-[#0F766E]/25',
    buttonBg: 'bg-[#0F766E] dark:bg-[#0D9488]',
    buttonHover: 'hover:bg-[#115E59] dark:hover:bg-[#0F766E]',
    buttonText: 'text-white',
    barHex: '#0D9488',
  },
  violet: {
    key: 'violet',
    label: 'Violeta',
    swatch: '#6D28D9',
    textLight: 'text-[#6D28D9]',
    textDark: 'dark:text-[#A78BFA]',
    softBg: 'bg-[#6D28D9]/8',
    softBgDark: 'dark:bg-[#8B5CF6]/12',
    ring: 'ring-[#6D28D9]/25',
    buttonBg: 'bg-[#6D28D9] dark:bg-[#7C3AED]',
    buttonHover: 'hover:bg-[#5B21B6] dark:hover:bg-[#6D28D9]',
    buttonText: 'text-white',
    barHex: '#7C3AED',
  },
  slate: {
    key: 'slate',
    label: 'Grafite',
    swatch: '#475569',
    textLight: 'text-[#334155]',
    textDark: 'dark:text-[#CBD5E1]',
    softBg: 'bg-[#475569]/8',
    softBgDark: 'dark:bg-[#94A3B8]/12',
    ring: 'ring-[#475569]/25',
    buttonBg: 'bg-[#334155] dark:bg-[#475569]',
    buttonHover: 'hover:bg-[#1E293B] dark:hover:bg-[#64748B]',
    buttonText: 'text-white',
    barHex: '#64748B',
  },
};

export const TEAM_COLOR_LIST: TeamColorPreset[] = Object.values(TEAM_COLORS);

export const TEAM_COLOR_CYCLE: TeamColorKey[] = [
  'emerald',
  'ink',
  'blue',
  'amber',
  'crimson',
  'teal',
  'violet',
  'slate',
];

export const TARGET_SCORE_PRESETS = [100, 200, 300, 500] as const;

export const GATO_WIN_PRESETS = [2, 3, 5, 10] as const;

export const POINTS_TO_GATO_TARGET_PRESETS = [12, 16, 20, 40] as const;

export const GATO_RULE_OPTIONS: {
  value: GatoRuleMode;
  label: string;
  description: string;
}[] = [
  {
    value: 'points_to_gato',
    label: 'Primeiro a fazer 4 pts ganha 1 gato',
    description:
      'A equipe que fizer 4 pontos primeiro ganha 1 gato e zera o contador de pontos de todas as equipes.',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  appName: 'Dominó Placar',
  theme: 'light',
  soundEnabled: true,
  vibrationEnabled: true,
  defaultTargetScore: 20,
  defaultMaxRounds: 0,
  defaultGatoRuleMode: 'points_to_gato',
  defaultPointsPerGato: 4,
  defaultGatoPointsValue: 4,
  defaultGatoAppliesTo: 'self',
  defaultGatoWinThreshold: 0,
  defaultTeamAColor: 'emerald',
  defaultTeamBColor: 'ink',
  quickPointValues: [1, 2, 4],
  ruleVersion: 5,
};

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getNextTeamLabel(count: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters[count] || String(count + 1);
  return `Equipe ${letter}`;
}

export function getNextTeamColor(existingColors: TeamColorKey[]): TeamColorKey {
  const available = TEAM_COLOR_CYCLE.find((c) => !existingColors.includes(c));
  return available || TEAM_COLOR_CYCLE[existingColors.length % TEAM_COLOR_CYCLE.length];
}

export function getMatchTitle(match: Match): string {
  return match.teams.map((t) => t.name).join(' × ');
}

export function getActiveTeamIds(match: Match): string[] {
  const validIds = new Set(match.teams.map((t) => t.id));
  const active: string[] = [];

  if (Array.isArray(match.activeTeamIds)) {
    for (const id of match.activeTeamIds) {
      if (validIds.has(id) && !active.includes(id) && active.length < 2) {
        active.push(id);
      }
    }
  }

  for (const team of match.teams) {
    if (active.length >= 2) break;
    if (!active.includes(team.id)) {
      active.push(team.id);
    }
  }

  return active;
}

export function getQueuedTeamIds(match: Match): string[] {
  const validIds = new Set(match.teams.map((t) => t.id));
  const activeSet = new Set(getActiveTeamIds(match));
  const queue: string[] = [];

  if (Array.isArray(match.queueTeamIds)) {
    for (const id of match.queueTeamIds) {
      if (validIds.has(id) && !activeSet.has(id) && !queue.includes(id)) {
        queue.push(id);
      }
    }
  }

  for (const team of match.teams) {
    if (!activeSet.has(team.id) && !queue.includes(team.id)) {
      queue.push(team.id);
    }
  }

  return queue;
}

export function getActiveTeams(match: Match): TeamState[] {
  const byId = new Map(match.teams.map((t) => [t.id, t]));
  return getActiveTeamIds(match)
    .map((id) => byId.get(id))
    .filter((t): t is TeamState => Boolean(t));
}

export function getQueuedTeams(match: Match): TeamState[] {
  const byId = new Map(match.teams.map((t) => [t.id, t]));
  return getQueuedTeamIds(match)
    .map((id) => byId.get(id))
    .filter((t): t is TeamState => Boolean(t));
}

export function getMatchLeaderInfo(match: Match): {
  leaders: TeamState[];
  diff: number;
  label: string;
  unit: 'pts' | 'gatos';
} {
  const activeTeams = getActiveTeams(match);
  if (activeTeams.length === 0) {
    return { leaders: [], diff: 0, label: '—', unit: 'pts' };
  }

  if (match.config.gatoRuleMode === 'points_to_gato') {
    const sorted = [...activeTeams].sort((a, b) => {
      if (b.gatos !== a.gatos) return b.gatos - a.gatos;
      return b.points - a.points;
    });
    const topGatos = sorted[0].gatos;
    const topPts = sorted[0].points;
    const leaders = sorted.filter(
      (t) => t.gatos === topGatos && t.points === topPts
    );
    const second = sorted.find(
      (t) => t.gatos < topGatos || t.points < topPts
    );
    const usingGatosDiff = !second || second.gatos < topGatos;
    const diff =
      leaders.length > 1
        ? 0
        : usingGatosDiff
          ? topGatos - (second?.gatos ?? 0)
          : topPts - (second?.points ?? 0);
    const label =
      leaders.length === activeTeams.length
        ? 'Empatado'
        : leaders.length > 1
          ? `Empate (${leaders.map((l) => l.name).join(', ')})`
          : leaders[0].name;

    return {
      leaders,
      diff,
      label,
      unit: usingGatosDiff ? 'gatos' : 'pts',
    };
  }

  const sorted = [...activeTeams].sort((a, b) => b.points - a.points);
  const topScore = sorted[0].points;
  const leaders = sorted.filter((t) => t.points === topScore);
  const secondScore = sorted.find((t) => t.points < topScore)?.points ?? 0;
  const diff = leaders.length > 1 ? 0 : topScore - secondScore;
  const label =
    leaders.length === activeTeams.length
      ? 'Empatado'
      : leaders.length > 1
        ? `Empate (${leaders.map((l) => l.name).join(', ')})`
        : leaders[0].name;

  return { leaders, diff, label, unit: 'pts' };
}

export function getMatchWinnerLabel(match: Match): string {
  if (match.status !== 'finished') return 'Em andamento';
  const ids = match.winnerIds || [];
  if (ids.length === 0) return 'Empate';
  const names = match.teams
    .filter((t) => ids.includes(t.id))
    .map((t) => t.name);
  if (names.length === 0) return 'Empate';
  if (names.length === 1) return names[0];
  return `Empate: ${names.join(' / ')}`;
}

export function formatDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}

export function formatTimeOnly(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export function formatRoundNumber(n: number): string {
  return String(Math.max(1, n)).padStart(2, '0');
}

export function getGatoRuleSummary(config: Match['config']): string {
  if (config.gatoRuleMode === 'points_to_gato') {
    const per = Math.max(1, config.pointsPerGato || 4);
    const meta =
      config.gatoWinThreshold > 0
        ? ` · Meta: ${config.gatoWinThreshold} gatos`
        : '';
    return `Primeiro a ${per} pts = +1 gato e zera${meta}`;
  }
  if (config.gatoRuleMode === 'separate') {
    return 'Gatos separados dos pontos';
  }
  if (config.gatoRuleMode === 'bonus_points') {
    const target =
      config.gatoAppliesTo === 'self' ? 'própria equipe' : 'demais equipes';
    return `Cada gato: +${config.gatoPointsValue} pts para ${target}`;
  }
  return `Vitória também ao atingir ${config.gatoWinThreshold} gatos`;
}

export function buildWhatsAppSummary(match: Match, appName: string): string {
  const statusLine =
    match.status === 'finished'
      ? 'Partida finalizada'
      : `Partida em andamento · Rodada ${formatRoundNumber(match.currentRound)}`;

  const leaderInfo = getMatchLeaderInfo(match);
  let resultLine = '';
  if (match.status === 'finished') {
    const winnerText = getMatchWinnerLabel(match);
    resultLine =
      (match.winnerIds?.length || 0) === 1
        ? `Vencedora: ${winnerText}`
        : `Resultado: ${winnerText}`;
    if (match.winReason) {
      resultLine += ` (${match.winReason})`;
    }
  } else if (leaderInfo.leaders.length === 1) {
    resultLine = `Líder: ${leaderInfo.label} (+${leaderInfo.diff} ${leaderInfo.unit})`;
  } else {
    resultLine = leaderInfo.label;
  }

  const teamBlocks = match.teams.flatMap((team) => [
    `*${team.name}*`,
    `Gatos: ${team.gatos} | Pontos: ${team.points}`,
    '',
  ]);

  const metaLine =
    match.config.gatoRuleMode === 'points_to_gato'
      ? match.config.gatoWinThreshold > 0
        ? `Meta: ${match.config.gatoWinThreshold} gatos (${match.config.pointsPerGato || 4} pts = 1 gato e zera)`
        : `Regra: Primeiro a ${match.config.pointsPerGato || 4} pts = 1 gato e zera`
      : `Meta: ${match.config.targetScore} pontos`;

  return [
    `*${appName}*`,
    statusLine,
    '',
    ...teamBlocks,
    metaLine,
    resultLine,
    `Data: ${formatDateTime(match.updatedAt)}`,
  ].join('\n');
}

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 18): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignorar se o dispositivo não suportar vibração
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playFeedbackSound(
  enabled: boolean,
  kind: 'point' | 'undo' | 'gato' | 'round' | 'win'
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      duration: number,
      startOffset = 0,
      volume = 0.06,
      type: OscillatorType = 'triangle'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(volume, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    if (kind === 'point') {
      playTone(540, 0.08, 0, 0.05, 'triangle');
    } else if (kind === 'undo') {
      playTone(340, 0.09, 0, 0.04, 'sine');
    } else if (kind === 'gato') {
      playTone(480, 0.07, 0, 0.055, 'sine');
      playTone(720, 0.11, 0.06, 0.055, 'sine');
    } else if (kind === 'round') {
      playTone(440, 0.09, 0, 0.05, 'triangle');
      playTone(660, 0.14, 0.09, 0.055, 'triangle');
    } else if (kind === 'win') {
      playTone(523.25, 0.12, 0, 0.06, 'triangle');
      playTone(659.25, 0.12, 0.11, 0.06, 'triangle');
      playTone(783.99, 0.14, 0.22, 0.065, 'triangle');
      playTone(1046.5, 0.28, 0.34, 0.07, 'triangle');
    }
  } catch {
    // Falha silenciosa se áudio bloqueado pelo navegador
  }
}

export function computeTeamStats(matches: Match[]): TeamAggregateStat[] {
  const map = new Map<string, TeamAggregateStat>();

  const ensureTeam = (name: string, color: TeamColorKey): TeamAggregateStat => {
    const key = name.trim().toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.color = color;
      return existing;
    }
    const created: TeamAggregateStat = {
      name: name.trim() || 'Equipe',
      color,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      ties: 0,
      totalPoints: 0,
      totalGatos: 0,
      avgPoints: 0,
      highestScore: 0,
      winRate: 0,
    };
    map.set(key, created);
    return created;
  };

  for (const match of matches) {
    const winnerIds = match.winnerIds || [];
    for (const team of match.teams) {
      const stat = ensureTeam(team.name, team.color);
      stat.matchesPlayed += 1;
      stat.totalPoints += team.points;
      stat.totalGatos += team.gatos;
      stat.highestScore = Math.max(stat.highestScore, team.points);

      if (match.status === 'finished') {
        if (winnerIds.length === 1 && winnerIds[0] === team.id) {
          stat.wins += 1;
        } else if (winnerIds.length > 1 && winnerIds.includes(team.id)) {
          stat.ties += 1;
        } else if (winnerIds.length === 0) {
          stat.ties += 1;
        } else {
          stat.losses += 1;
        }
      }
    }
  }

  return Array.from(map.values())
    .map((stat) => {
      const finishedCount = stat.wins + stat.losses + stat.ties;
      return {
        ...stat,
        avgPoints:
          stat.matchesPlayed > 0
            ? Math.round((stat.totalPoints / stat.matchesPlayed) * 10) / 10
            : 0,
        winRate:
          finishedCount > 0 ? Math.round((stat.wins / finishedCount) * 100) : 0,
      };
    })
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.totalPoints - a.totalPoints;
    });
}
