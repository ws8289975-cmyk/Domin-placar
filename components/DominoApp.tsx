'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DEFAULT_SETTINGS,
  generateId,
  getActiveTeamIds,
  getActiveTeams,
  getQueuedTeamIds,
  getQueuedTeams,
  playFeedbackSound,
  triggerHaptic,
} from '@/lib/domino-constants';
import {
  clearAllLocalData,
  exportBackupJson,
  loadActiveMatchId,
  loadFavorites,
  loadMatches,
  loadSettings,
  saveActiveMatchId,
  saveFavorites,
  saveMatches,
  saveSettings,
} from '@/lib/storage';
import type {
  AppSettings,
  AppView,
  DuelResult,
  FavoriteTeam,
  Match,
  PersistedBackup,
  ScoreEvent,
  TeamColorKey,
  TeamState,
} from '@/lib/types';
import { AppShell } from './AppShell';
import { HistoryView } from './HistoryView';
import { HomeView } from './HomeView';
import { NewMatchView } from './NewMatchView';
import { PrintReport } from './PrintReport';
import { ScoreboardView } from './ScoreboardView';
import { SettingsView } from './SettingsView';
import { ShareModal } from './ShareModal';
import { StatsView } from './StatsView';

function checkAutoWinner(
  match: Match
): { winnerIds: string[]; winReason: string } | null {
  const { targetScore, gatoRuleMode, gatoWinThreshold } = match.config;
  const activeTeams = getActiveTeams(match);

  if (gatoRuleMode === 'points_to_gato') {
    if (gatoWinThreshold > 0) {
      const getDuelGatos = (t: TeamState) =>
        Math.max(0, t.gatos - (match.roundStartSnapshots[t.id]?.gatos ?? 0));
      const reachedGatos = activeTeams.filter(
        (t) => getDuelGatos(t) >= gatoWinThreshold
      );
      if (reachedGatos.length > 0) {
        const maxDuelGatos = Math.max(...activeTeams.map(getDuelGatos));
        const winnerIds = activeTeams
          .filter((t) => getDuelGatos(t) === maxDuelGatos)
          .map((t) => t.id);
        return {
          winnerIds,
          winReason:
            winnerIds.length > 1
              ? `Empate na meta de ${gatoWinThreshold} gatos`
              : `Atingiu a meta de ${gatoWinThreshold} gatos`,
        };
      }
    }
    return null;
  }

  const reachedTarget = activeTeams.filter((t) => t.points >= targetScore);
  if (reachedTarget.length > 0) {
    const maxPts = Math.max(...activeTeams.map((t) => t.points));
    const winnerIds = activeTeams
      .filter((t) => t.points === maxPts)
      .map((t) => t.id);
    return {
      winnerIds,
      winReason:
        winnerIds.length > 1
          ? `Empate na meta de ${targetScore} pontos`
          : `Atingiu a meta de ${targetScore} pontos`,
    };
  }

  if (gatoRuleMode === 'auto_win' && gatoWinThreshold > 0) {
    const reachedGatos = activeTeams.filter((t) => t.gatos >= gatoWinThreshold);
    if (reachedGatos.length > 0) {
      const maxGatos = Math.max(...activeTeams.map((t) => t.gatos));
      const winnerIds = activeTeams
        .filter((t) => t.gatos === maxGatos)
        .map((t) => t.id);
      return {
        winnerIds,
        winReason:
          winnerIds.length > 1
            ? `Empate no limite de ${gatoWinThreshold} gatos`
            : `Atingiu ${gatoWinThreshold} gatos`,
      };
    }
  }

  return null;
}

function rotateTableAfterExit(
  match: Match,
  loserId: string,
  timestamp: string,
  preferredEnteringId?: string
): {
  nextMatch: Match;
  winnerName: string;
  loserName: string;
  enteringName: string;
} | null {
  const activeIds = getActiveTeamIds(match);
  const queueIds = getQueuedTeamIds(match);
  if (activeIds.length < 2 || queueIds.length === 0) return null;
  if (!activeIds.includes(loserId)) return null;

  const winnerId = activeIds.find((id) => id !== loserId);
  const enteringId =
    preferredEnteringId && queueIds.includes(preferredEnteringId)
      ? preferredEnteringId
      : queueIds[0];
  if (!winnerId || !enteringId) return null;

  const winnerTeam = match.teams.find((t) => t.id === winnerId);
  const loserTeam = match.teams.find((t) => t.id === loserId);
  const enteringTeam = match.teams.find((t) => t.id === enteringId);
  if (!winnerTeam || !loserTeam || !enteringTeam) return null;

  const duel: DuelResult = {
    id: generateId(),
    finishedAt: timestamp,
    winnerId,
    loserId,
    winnerName: winnerTeam.name,
    loserName: loserTeam.name,
    winnerGatos: winnerTeam.gatos,
    loserGatos: loserTeam.gatos,
  };

  const resetSnapshots: Record<string, { points: number; gatos: number }> = {};
  for (const t of match.teams) {
    // Preserve cumulative gatos; only reset points for the new duel
    resetSnapshots[t.id] = { points: 0, gatos: t.gatos };
  }

  const remainingQueue = queueIds.filter((id) => id !== enteringId);

  const nextMatch: Match = {
    ...match,
    teams: match.teams.map((t) => ({ ...t, points: 0 })),
    activeTeamIds: [winnerId, enteringId],
    queueTeamIds: [...remainingQueue, loserId],
    duelHistory: [...(match.duelHistory || []), duel],
    currentRound: match.currentRound + 1,
    events: [],
    roundStartSnapshots: resetSnapshots,
    updatedAt: timestamp,
  };

  return {
    nextMatch,
    winnerName: winnerTeam.name,
    loserName: loserTeam.name,
    enteringName: enteringTeam.name,
  };
}

function recalculateFromEvents(match: Match, events: ScoreEvent[]): Match {
  const totals = new Map<string, { points: number; gatos: number }>();
  for (const t of match.teams) {
    totals.set(t.id, {
      points: 0,
      gatos: match.roundStartSnapshots[t.id]?.gatos ?? 0,
    });
  }

  const isPointsToGato = match.config.gatoRuleMode === 'points_to_gato';
  const perGato = Math.max(1, match.config.pointsPerGato || 4);

  for (const ev of events) {
    const entry = totals.get(ev.teamId);
    if (ev.type === 'points' && entry) {
      entry.points = Math.max(0, entry.points + ev.delta);
      if (isPointsToGato && entry.points >= perGato) {
        const earned = Math.floor(entry.points / perGato);
        entry.gatos += earned;
        // First team to reach threshold wins gato(s) and resets ALL teams' points counter to 0
        for (const t of totals.values()) {
          t.points = 0;
        }
      }
    } else if (ev.type === 'gato') {
      if (isPointsToGato && entry) {
        if (ev.delta > 0) {
          entry.gatos += ev.delta;
          for (const t of totals.values()) {
            t.points = 0;
          }
        } else {
          entry.gatos = Math.max(0, entry.gatos + ev.delta);
        }
      } else {
        if (entry) entry.gatos = Math.max(0, entry.gatos + ev.delta);
        if (ev.bonusPointsDelta && ev.bonusTargetIds) {
          for (const targetId of ev.bonusTargetIds) {
            const targetEntry = totals.get(targetId);
            if (targetEntry) {
              targetEntry.points = Math.max(
                0,
                targetEntry.points + ev.bonusPointsDelta
              );
            }
          }
        }
      }
    }
  }

  return {
    ...match,
    teams: match.teams.map((t) => {
      const calc = totals.get(t.id);
      return {
        ...t,
        points: Math.max(0, calc?.points ?? 0),
        gatos: Math.max(0, calc?.gatos ?? 0),
      };
    }),
    events,
    updatedAt: new Date().toISOString(),
  };
}

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function DominoApp() {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    getServerSnapshot
  );

  if (!isClient) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] dark:bg-[#0B0D0C]">
        <p className="font-display text-sm font-medium text-[#646B67] dark:text-[#8E9B94]">
          Carregando {DEFAULT_SETTINGS.appName}...
        </p>
      </div>
    );
  }

  return <DominoAppInner />;
}

function DominoAppInner() {
  const [view, setView] = useState<AppView>('home');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [matches, setMatches] = useState<Match[]>(() => loadMatches());
  const [favorites, setFavorites] = useState<FavoriteTeam[]>(() =>
    loadFavorites()
  );
  const [activeMatchId, setActiveMatchId] = useState<string | null>(() => {
    const savedMatches = loadMatches();
    const savedActive = loadActiveMatchId();
    if (savedActive && savedMatches.some((m) => m.id === savedActive)) {
      return savedActive;
    }
    return savedMatches.find((m) => m.status === 'in_progress')?.id ?? null;
  });
  const [shareMatch, setShareMatch] = useState<Match | null>(null);
  const [printMatch, setPrintMatch] = useState<Match | null>(null);
  const [pendingExit, setPendingExit] = useState<{
    matchId: string;
    loserId: string;
    winnerName: string;
    loserName: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Apply theme class & document title
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    document.title = settings.appName || 'Dominó Placar';
  }, [settings.theme, settings.appName]);

  // Auto-save to localStorage
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveMatches(matches);
  }, [matches]);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    saveActiveMatchId(activeMatchId);
  }, [activeMatchId]);

  const activeMatch = useMemo(() => {
    if (activeMatchId) {
      const found = matches.find((m) => m.id === activeMatchId);
      if (found) return found;
    }
    return matches.find((m) => m.status === 'in_progress') ?? null;
  }, [matches, activeMatchId]);

  const updateMatch = useCallback(
    (matchId: string, updater: (prev: Match) => Match) => {
      setMatches((prevList) =>
        prevList.map((m) => (m.id === matchId ? updater(m) : m))
      );
    },
    []
  );

  const handleCreateMatch = useCallback(
    (match: Match) => {
      setMatches((prev) => [match, ...prev]);
      setActiveMatchId(match.id);
      setPendingExit(null);
      setView('scoreboard');
      playFeedbackSound(settings.soundEnabled, 'round');
      notify('Partida iniciada e salva automaticamente.');
    },
    [settings.soundEnabled, notify]
  );

  const handleContinueMatch = useCallback((matchId: string) => {
    setActiveMatchId(matchId);
    setPendingExit(null);
    setView('scoreboard');
  }, []);

  const handleAddPoints = useCallback(
    (teamId: string, delta: number, customLabel?: string) => {
      if (!activeMatch || activeMatch.status === 'finished') return;

      const team = activeMatch.teams.find((t) => t.id === teamId);
      if (!team) return;
      const clampedNext = Math.max(0, team.points + delta);
      const effectiveDelta = clampedNext - team.points;
      if (effectiveDelta === 0) return;

      const isPointsToGato = activeMatch.config.gatoRuleMode === 'points_to_gato';
      const perGato = Math.max(1, activeMatch.config.pointsPerGato || 4);
      const earnedGatos =
        isPointsToGato && clampedNext >= perGato
          ? Math.floor(clampedNext / perGato)
          : 0;

      let label =
        customLabel ||
        `${effectiveDelta > 0 ? `+${effectiveDelta}` : effectiveDelta} ${
          Math.abs(effectiveDelta) === 1 ? 'ponto' : 'pontos'
        }`;
      if (earnedGatos > 0) {
        label += ` · +${earnedGatos} ${
          earnedGatos === 1 ? 'gato' : 'gatos'
        } e pontos zerados`;
      }

      const event: ScoreEvent = {
        id: generateId(),
        timestamp: new Date().toISOString(),
        round: activeMatch.currentRound,
        teamId,
        type: 'points',
        delta: effectiveDelta,
        autoGatosDelta: earnedGatos > 0 ? earnedGatos : undefined,
        label,
      };

      const nextMatchBase: Match = {
        ...activeMatch,
        teams: activeMatch.teams.map((t) => {
          if (earnedGatos > 0) {
            return {
              ...t,
              points: 0,
              gatos: t.id === teamId ? t.gatos + earnedGatos : t.gatos,
            };
          }
          if (t.id !== teamId) return t;
          return { ...t, points: Math.max(0, t.points + effectiveDelta) };
        }),
        events: [...activeMatch.events, event],
        updatedAt: event.timestamp,
      };

      const autoWin = checkAutoWinner(nextMatchBase);
      const queuedNow = getQueuedTeams(nextMatchBase);
      const hasQueue = queuedNow.length > 0;

      if (autoWin && hasQueue && autoWin.winnerIds.length === 1) {
        const winnerId = autoWin.winnerIds[0];
        const loserId = getActiveTeamIds(nextMatchBase).find(
          (id) => id !== winnerId
        );
        if (loserId && queuedNow.length > 1) {
          const winnerTeam = nextMatchBase.teams.find((t) => t.id === winnerId);
          const loserTeam = nextMatchBase.teams.find((t) => t.id === loserId);
          updateMatch(activeMatch.id, () => nextMatchBase);
          setPendingExit({
            matchId: activeMatch.id,
            loserId,
            winnerName: winnerTeam?.name ?? '',
            loserName: loserTeam?.name ?? '',
          });
          playFeedbackSound(settings.soundEnabled, 'win');
          triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
          return;
        }
        const rotated = loserId
          ? rotateTableAfterExit(nextMatchBase, loserId, event.timestamp)
          : null;

        if (rotated) {
          updateMatch(activeMatch.id, () => rotated.nextMatch);
          playFeedbackSound(settings.soundEnabled, 'win');
          triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
          notify(
            `${rotated.winnerName} venceu! ${rotated.loserName} foi para a fila e ${rotated.enteringName} entrou.`
          );
          return;
        }
      }

      updateMatch(activeMatch.id, () =>
        autoWin
          ? {
              ...nextMatchBase,
              status: 'finished',
              winnerIds: autoWin.winnerIds,
              winReason: autoWin.winReason,
              finishedAt: event.timestamp,
            }
          : nextMatchBase
      );

      if (autoWin) {
        playFeedbackSound(settings.soundEnabled, 'win');
        triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
      } else if (earnedGatos > 0) {
        playFeedbackSound(settings.soundEnabled, 'gato');
        triggerHaptic(settings.vibrationEnabled, [20, 35, 20]);
        notify(
          `${team.name} fez ${perGato} pts! +${earnedGatos} ${
            earnedGatos === 1 ? 'gato' : 'gatos'
          } e pontos zerados.`
        );
      } else {
        playFeedbackSound(
          settings.soundEnabled,
          effectiveDelta > 0 ? 'point' : 'undo'
        );
        triggerHaptic(settings.vibrationEnabled, 18);
      }
    },
    [
      activeMatch,
      settings.soundEnabled,
      settings.vibrationEnabled,
      updateMatch,
      notify,
    ]
  );

  const handleAdjustGato = useCallback(
    (teamId: string, delta: 1 | -1) => {
      if (!activeMatch || activeMatch.status === 'finished') return;

      const team = activeMatch.teams.find((t) => t.id === teamId);
      if (!team) return;
      if (delta === -1 && team.gatos <= 0) return;

      const isPointsToGato = activeMatch.config.gatoRuleMode === 'points_to_gato';

      let bonusPointsDelta = 0;
      let bonusTargetIds: string[] | undefined;
      let label = delta === 1 ? '+1 gato' : '−1 gato';

      if (isPointsToGato) {
        label =
          delta === 1 ? '+1 gato (pontos zerados)' : '−1 gato';
      } else if (activeMatch.config.gatoRuleMode === 'bonus_points') {
        bonusTargetIds =
          activeMatch.config.gatoAppliesTo === 'self'
            ? [teamId]
            : activeMatch.teams.filter((t) => t.id !== teamId).map((t) => t.id);
        bonusPointsDelta = delta * activeMatch.config.gatoPointsValue;
        const targetLabel =
          activeMatch.config.gatoAppliesTo === 'self'
            ? team.name
            : 'demais equipes';
        label = `${delta === 1 ? '+1' : '−1'} gato (${
          bonusPointsDelta > 0 ? `+${bonusPointsDelta}` : bonusPointsDelta
        } pts p/ ${targetLabel})`;
      }

      const event: ScoreEvent = {
        id: generateId(),
        timestamp: new Date().toISOString(),
        round: activeMatch.currentRound,
        teamId,
        type: 'gato',
        delta,
        bonusPointsDelta: bonusPointsDelta !== 0 ? bonusPointsDelta : undefined,
        bonusTargetIds,
        label,
      };

      const nextMatchBase: Match = {
        ...activeMatch,
        teams: activeMatch.teams.map((t) => {
          if (isPointsToGato) {
            return {
              ...t,
              points: delta === 1 ? 0 : t.points,
              gatos: t.id === teamId ? Math.max(0, t.gatos + delta) : t.gatos,
            };
          }
          let nextGatos = t.gatos;
          let nextPoints = t.points;
          if (t.id === teamId) nextGatos = Math.max(0, nextGatos + delta);
          if (bonusPointsDelta !== 0 && bonusTargetIds?.includes(t.id)) {
            nextPoints = Math.max(0, nextPoints + bonusPointsDelta);
          }
          return { ...t, gatos: nextGatos, points: nextPoints };
        }),
        events: [...activeMatch.events, event],
        updatedAt: event.timestamp,
      };

      const autoWin = checkAutoWinner(nextMatchBase);
      const queuedNow = getQueuedTeams(nextMatchBase);
      const hasQueue = queuedNow.length > 0;

      if (autoWin && hasQueue && autoWin.winnerIds.length === 1) {
        const winnerId = autoWin.winnerIds[0];
        const loserId = getActiveTeamIds(nextMatchBase).find(
          (id) => id !== winnerId
        );
        if (loserId && queuedNow.length > 1) {
          const winnerTeam = nextMatchBase.teams.find((t) => t.id === winnerId);
          const loserTeam = nextMatchBase.teams.find((t) => t.id === loserId);
          updateMatch(activeMatch.id, () => nextMatchBase);
          setPendingExit({
            matchId: activeMatch.id,
            loserId,
            winnerName: winnerTeam?.name ?? '',
            loserName: loserTeam?.name ?? '',
          });
          playFeedbackSound(settings.soundEnabled, 'win');
          triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
          return;
        }
        const rotated = loserId
          ? rotateTableAfterExit(nextMatchBase, loserId, event.timestamp)
          : null;

        if (rotated) {
          updateMatch(activeMatch.id, () => rotated.nextMatch);
          playFeedbackSound(settings.soundEnabled, 'win');
          triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
          notify(
            `${rotated.winnerName} venceu! ${rotated.loserName} foi para a fila e ${rotated.enteringName} entrou.`
          );
          return;
        }
      }

      updateMatch(activeMatch.id, () =>
        autoWin
          ? {
              ...nextMatchBase,
              status: 'finished',
              winnerIds: autoWin.winnerIds,
              winReason: autoWin.winReason,
              finishedAt: event.timestamp,
            }
          : nextMatchBase
      );

      if (autoWin) {
        playFeedbackSound(settings.soundEnabled, 'win');
        triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
      } else if (isPointsToGato && delta === 1) {
        playFeedbackSound(settings.soundEnabled, 'gato');
        triggerHaptic(settings.vibrationEnabled, [16, 28, 16]);
        notify(`${team.name} ganhou +1 gato e os pontos foram zerados.`);
      } else {
        playFeedbackSound(settings.soundEnabled, delta === 1 ? 'gato' : 'undo');
        triggerHaptic(settings.vibrationEnabled, delta === 1 ? [16, 28, 16] : 14);
      }
    },
    [
      activeMatch,
      settings.soundEnabled,
      settings.vibrationEnabled,
      updateMatch,
      notify,
    ]
  );

  const handleTeamExit = useCallback(
    (loserTeamId: string, enteringTeamId?: string) => {
      if (!activeMatch || activeMatch.status === 'finished') return;
      const rotated = rotateTableAfterExit(
        activeMatch,
        loserTeamId,
        new Date().toISOString(),
        enteringTeamId
      );
      if (!rotated) return;
      setPendingExit(null);
      updateMatch(activeMatch.id, () => rotated.nextMatch);
      playFeedbackSound(settings.soundEnabled, 'round');
      triggerHaptic(settings.vibrationEnabled, [20, 35]);
      notify(
        `${rotated.loserName} saiu para o fim da fila e ${rotated.enteringName} entrou na mesa.`
      );
    },
    [
      activeMatch,
      settings.soundEnabled,
      settings.vibrationEnabled,
      updateMatch,
      notify,
    ]
  );

  const handleCancelPendingExit = useCallback(() => {
    setPendingExit(null);
  }, []);

  const handleAddTeamToMatch = useCallback(
    (name: string, color: TeamColorKey) => {
      if (!activeMatch || activeMatch.status === 'finished') return;
      const newTeam: TeamState = {
        id: generateId(),
        name,
        color,
        points: 0,
        gatos: 0,
      };
      const alreadyTwoActive = getActiveTeamIds(activeMatch).length >= 2;
      updateMatch(activeMatch.id, (prev) => {
        const currentActive = getActiveTeamIds(prev);
        const currentQueue = getQueuedTeamIds(prev);
        return {
          ...prev,
          teams: [...prev.teams, newTeam],
          activeTeamIds:
            currentActive.length < 2
              ? [...currentActive, newTeam.id]
              : currentActive,
          queueTeamIds:
            currentActive.length >= 2
              ? [...currentQueue, newTeam.id]
              : currentQueue,
          roundStartSnapshots: {
            ...prev.roundStartSnapshots,
            [newTeam.id]: { points: 0, gatos: 0 },
          },
          updatedAt: new Date().toISOString(),
        };
      });
      notify(
        alreadyTwoActive
          ? `"${name}" entrou na fila de espera.`
          : `"${name}" adicionada à partida.`
      );
    },
    [activeMatch, updateMatch, notify]
  );

  const handleUndo = useCallback(() => {
    if (!activeMatch || activeMatch.events.length === 0) return;
    const last = activeMatch.events[activeMatch.events.length - 1];
    updateMatch(activeMatch.id, (prev) =>
      recalculateFromEvents(prev, prev.events.slice(0, -1))
    );
    playFeedbackSound(settings.soundEnabled, 'undo');
    triggerHaptic(settings.vibrationEnabled, 14);
    notify(`Desfeito: ${last.label}`);
  }, [
    activeMatch,
    settings.soundEnabled,
    settings.vibrationEnabled,
    updateMatch,
    notify,
  ]);

  const handleFinishMatch = useCallback(() => {
    if (!activeMatch) return;
    const now = new Date().toISOString();
    updateMatch(activeMatch.id, (prev) => {
      let winnerIds: string[] = [];
      if (prev.teams.length > 0) {
        if (prev.config.gatoRuleMode === 'points_to_gato') {
          const maxGatos = Math.max(...prev.teams.map((t) => t.gatos));
          const topGatoTeams = prev.teams.filter((t) => t.gatos === maxGatos);
          const maxPts = Math.max(...topGatoTeams.map((t) => t.points));
          winnerIds = topGatoTeams
            .filter((t) => t.points === maxPts)
            .map((t) => t.id);
        } else {
          const maxPts = Math.max(...prev.teams.map((t) => t.points));
          winnerIds = prev.teams
            .filter((t) => t.points === maxPts)
            .map((t) => t.id);
        }
      }
      return {
        ...prev,
        status: 'finished',
        winnerIds,
        winReason: 'Jogos encerrados',
        finishedAt: now,
        updatedAt: now,
      };
    });
    setPendingExit(null);
    playFeedbackSound(settings.soundEnabled, 'win');
    triggerHaptic(settings.vibrationEnabled, [30, 50, 60]);
    notify('Jogos encerrados e salvos no histórico.');
  }, [
    activeMatch,
    settings.soundEnabled,
    settings.vibrationEnabled,
    updateMatch,
    notify,
  ]);

  const handleReopenMatch = useCallback(() => {
    if (!activeMatch) return;
    updateMatch(activeMatch.id, (prev) => ({
      ...prev,
      status: 'in_progress',
      winnerIds: undefined,
      winReason: undefined,
      finishedAt: undefined,
      updatedAt: new Date().toISOString(),
    }));
    notify('Placar reaberto.');
  }, [activeMatch, updateMatch, notify]);

  const handleRematch = useCallback(
    (source: Match) => {
      const now = new Date().toISOString();
      const freshTeams: TeamState[] = source.teams.map((t) => ({
        id: generateId(),
        name: t.name,
        color: t.color,
        points: 0,
        gatos: 0,
      }));
      const snapshots: Record<string, { points: number; gatos: number }> = {};
      for (const t of freshTeams) {
        snapshots[t.id] = { points: 0, gatos: 0 };
      }

      const rematch: Match = {
        id: generateId(),
        status: 'in_progress',
        createdAt: now,
        updatedAt: now,
        config: { ...source.config },
        teams: freshTeams,
        activeTeamIds: freshTeams.slice(0, 2).map((t) => t.id),
        queueTeamIds: freshTeams.slice(2).map((t) => t.id),
        duelHistory: [],
        currentRound: 1,
        events: [],
        rounds: [],
        roundStartSnapshots: snapshots,
      };
      setMatches((prev) => [rematch, ...prev]);
      setActiveMatchId(rematch.id);
      setView('scoreboard');
      playFeedbackSound(settings.soundEnabled, 'round');
      notify('Revanche iniciada!');
    },
    [settings.soundEnabled, notify]
  );

  const handleResetToHome = useCallback(() => {
    setPendingExit(null);
    setActiveMatchId(null);
    setView('home');
  }, []);

  const handleDeleteMatch = useCallback(
    (matchId: string) => {
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      if (activeMatchId === matchId) {
        setActiveMatchId(null);
      }
      notify('Partida excluída do histórico.');
    },
    [activeMatchId, notify]
  );

  const handleSaveFavorite = useCallback((team: FavoriteTeam) => {
    setFavorites((prev) => {
      const filtered = prev.filter(
        (f) => f.name.trim().toLowerCase() !== team.name.trim().toLowerCase()
      );
      return [team, ...filtered];
    });
  }, []);

  const handleDeleteFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => prev.filter((f) => f.id !== id));
      notify('Equipe favorita removida.');
    },
    [notify]
  );

  const handleExportBackup = useCallback(() => {
    exportBackupJson({
      settings,
      matches,
      favoriteTeams: favorites,
      activeMatchId,
    });
    notify('Backup .json exportado.');
  }, [settings, matches, favorites, activeMatchId, notify]);

  const handleImportBackup = useCallback((backup: PersistedBackup) => {
    setSettings(backup.settings);
    setMatches(backup.matches);
    setFavorites(backup.favoriteTeams);
    setActiveMatchId(backup.activeMatchId);
  }, []);

  const handleClearAllData = useCallback(() => {
    clearAllLocalData();
    setSettings(DEFAULT_SETTINGS);
    setMatches([]);
    setFavorites([]);
    setActiveMatchId(null);
    setPendingExit(null);
    setView('home');
    notify('Todos os dados locais foram apagados.');
  }, [notify]);

  const handleTriggerPrint = useCallback((match: Match) => {
    setPrintMatch(match);
    setTimeout(() => {
      window.print();
    }, 120);
  }, []);

  return (
    <>
      <AppShell activeView={view}>
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {view === 'home' && (
              <HomeView onStartNewMatch={() => setView('new-match')} />
            )}

            {view === 'new-match' && (
              <NewMatchView
                settings={settings}
                favorites={favorites}
                onCreateMatch={handleCreateMatch}
                onSaveFavorite={handleSaveFavorite}
                onCancel={() => setView(activeMatch ? 'scoreboard' : 'home')}
                onNotify={notify}
              />
            )}

            {view === 'scoreboard' && activeMatch && (
              <ScoreboardView
                match={activeMatch}
                onAddPoints={handleAddPoints}
                onAdjustGato={handleAdjustGato}
                onAddTeam={handleAddTeamToMatch}
                onTeamExit={handleTeamExit}
                pendingExit={
                  pendingExit && pendingExit.matchId === activeMatch.id
                    ? pendingExit
                    : null
                }
                onCancelPendingExit={handleCancelPendingExit}
                onUndo={handleUndo}
                onFinishMatch={handleFinishMatch}
                onReopenMatch={handleReopenMatch}
                onReset={handleResetToHome}
                onShare={() => setShareMatch(activeMatch)}
                onGoHistory={() => setView('history')}
              />
            )}

            {view === 'history' && (
              <HistoryView
                matches={matches}
                onContinueMatch={handleContinueMatch}
                onRematch={handleRematch}
                onDeleteMatch={handleDeleteMatch}
                onShareMatch={setShareMatch}
                onNewMatch={() => setView('new-match')}
              />
            )}

            {view === 'stats' && (
              <StatsView
                matches={matches}
                isDark={settings.theme === 'dark'}
                onNewMatch={() => setView('new-match')}
              />
            )}

            {view === 'settings' && (
              <SettingsView
                settings={settings}
                favorites={favorites}
                matchesCount={matches.length}
                onUpdateSettings={setSettings}
                onSaveFavorite={handleSaveFavorite}
                onDeleteFavorite={handleDeleteFavorite}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onClearAllData={handleClearAllData}
                onNotify={notify}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      {/* Share Modal */}
      <ShareModal
        open={Boolean(shareMatch)}
        match={shareMatch}
        appName={settings.appName}
        onClose={() => setShareMatch(null)}
        onPrintPdf={() => {
          if (shareMatch) handleTriggerPrint(shareMatch);
        }}
      />

      {/* Dedicated PDF Print Report */}
      <PrintReport match={printMatch} appName={settings.appName} />

      {/* Quiet Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="no-print pointer-events-none fixed bottom-20 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#111312] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg md:bottom-6 dark:bg-[#F4F5F4] dark:text-[#0B0D0C]"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
