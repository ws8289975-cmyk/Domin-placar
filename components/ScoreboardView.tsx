'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Cat,
  Check,
  Flag,
  LogOut,
  Minus,
  Plus,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatRoundNumber,
  getActiveTeams,
  getGatoRuleSummary,
  getMatchLeaderInfo,
  getMatchTitle,
  getMatchWinnerLabel,
  getNextTeamColor,
  getNextTeamLabel,
  getQueuedTeams,
  TEAM_COLOR_LIST,
  TEAM_COLORS,
} from '@/lib/domino-constants';
import type { Match, TeamColorKey, TeamState } from '@/lib/types';
import { ConfirmModal } from './ConfirmModal';

interface ScoreboardViewProps {
  match: Match;
  onAddPoints: (teamId: string, delta: number, label?: string) => void;
  onAdjustGato: (teamId: string, delta: 1 | -1) => void;
  onAddTeam: (name: string, color: TeamColorKey) => void;
  onTeamExit: (loserTeamId: string, enteringTeamId?: string) => void;
  pendingExit?: {
    matchId: string;
    loserId: string;
    winnerName: string;
    loserName: string;
  } | null;
  onCancelPendingExit?: () => void;
  onUndo: () => void;
  onFinishMatch: () => void;
  onReopenMatch: () => void;
  onReset: () => void;
  onShare: () => void;
  onGoHistory: () => void;
}

const MAX_TEAMS = 8;

export function ScoreboardView({
  match,
  onAddPoints,
  onAdjustGato,
  onAddTeam,
  onTeamExit,
  pendingExit,
  onCancelPendingExit,
  onUndo,
  onFinishMatch,
  onReopenMatch,
  onReset,
  onShare,
  onGoHistory,
}: ScoreboardViewProps) {
  const [showAddTeamDialog, setShowAddTeamDialog] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [manualExitTeamId, setManualExitTeamId] = useState<string | null>(null);
  const [selectedQueueTeamId, setSelectedQueueTeamId] = useState<string | null>(
    null
  );
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState<TeamColorKey>('blue');
  const [dismissedWinKey, setDismissedWinKey] = useState<string | null>(null);

  const currentWinKey = `${match.id}:${match.finishedAt ?? ''}`;
  const winnerDismissed = dismissedWinKey === currentWinKey;

  // Keyboard shortcut Ctrl/Cmd + Z for Undo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z' &&
        !e.shiftKey
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        if (match.events.length > 0 && match.status === 'in_progress') {
          e.preventDefault();
          onUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match.events.length, match.status, onUndo]);

  const leaderInfo = getMatchLeaderInfo(match);
  const isFinished = match.status === 'finished';
  const showWinnerModal = isFinished && !winnerDismissed;
  const winnerLabel = getMatchWinnerLabel(match);
  const hasSingleWinner = (match.winnerIds?.length || 0) === 1;
  const isPointsToGatoMode = match.config.gatoRuleMode === 'points_to_gato';
  const headerMetaLabel = isPointsToGatoMode
    ? match.config.gatoWinThreshold > 0
      ? `Meta ${match.config.gatoWinThreshold} gatos`
      : 'Livre'
    : `Meta ${match.config.targetScore} pts`;

  const openAddTeamModal = () => {
    setNewTeamName(getNextTeamLabel(match.teams.length));
    setNewTeamColor(getNextTeamColor(match.teams.map((t) => t.color)));
    setShowAddTeamDialog(true);
  };

  const handleConfirmAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTeamName.trim() || getNextTeamLabel(match.teams.length);
    onAddTeam(label, newTeamColor);
    setShowAddTeamDialog(false);
  };

  const activeTeams = getActiveTeams(match);
  const queuedTeams = getQueuedTeams(match);
  const hasQueue = queuedTeams.length > 0;
  const gridClass = 'grid-cols-1 lg:grid-cols-2';

  const effectiveExitLoserId = pendingExit?.loserId ?? manualExitTeamId;
  const effectiveExitLoserTeam = effectiveExitLoserId
    ? activeTeams.find((t) => t.id === effectiveExitLoserId) ?? null
    : null;
  const showChooseEnteringModal =
    !isFinished && Boolean(effectiveExitLoserTeam) && queuedTeams.length > 0;

  const selectedQueueTeam = selectedQueueTeamId
    ? queuedTeams.find((t) => t.id === selectedQueueTeamId) ?? null
    : null;
  const showReplaceActiveModal =
    !isFinished && !showChooseEnteringModal && Boolean(selectedQueueTeam);

  const handleRequestTeamExit = (teamId: string) => {
    if (queuedTeams.length === 1) {
      onTeamExit(teamId, queuedTeams[0].id);
      return;
    }
    if (queuedTeams.length > 1) {
      setManualExitTeamId(teamId);
    }
  };

  const handleConfirmEnteringTeam = (enteringTeamId: string) => {
    if (!effectiveExitLoserTeam) return;
    onTeamExit(effectiveExitLoserTeam.id, enteringTeamId);
    setManualExitTeamId(null);
  };

  const handleCloseEnteringModal = () => {
    setManualExitTeamId(null);
    if (pendingExit && onCancelPendingExit) onCancelPendingExit();
  };

  const handleConfirmReplaceActive = (activeTeamId: string) => {
    if (!selectedQueueTeam) return;
    onTeamExit(activeTeamId, selectedQueueTeam.id);
    setSelectedQueueTeamId(null);
  };

  const renderTeamPanel = (team: TeamState) => {
    const preset = TEAM_COLORS[team.color];
    const isInk = team.color === 'ink';
    const swatchHex = isInk ? '#E2E8F0' : preset.swatch;
    const barHex = isInk ? '#CBD5E1' : preset.barHex;
    const quickBtnColor = isInk
      ? 'bg-[#F1F5F9] hover:bg-white text-[#090D0B]'
      : `${preset.buttonBg} ${preset.buttonHover} ${preset.buttonText}`;

    const isPointsToGato = match.config.gatoRuleMode === 'points_to_gato';
    const perGato = Math.max(1, match.config.pointsPerGato || 4);
    const gatoProgress = isPointsToGato
      ? Math.min(perGato, Math.max(0, team.points))
      : 0;
    const progress = isPointsToGato
      ? Math.min(100, Math.round((gatoProgress / perGato) * 100))
      : Math.min(
          100,
          Math.round((Math.max(0, team.points) / match.config.targetScore) * 100)
        );
    const isLeading =
      leaderInfo.leaders.length === 1 && leaderInfo.leaders[0].id === team.id;

    return (
      <section
        key={team.id}
        className={`flex flex-col justify-between rounded-2xl border p-5 backdrop-blur-md transition-colors sm:p-6 ${
          isLeading
            ? 'border-[#10B981]/55 bg-gradient-to-b from-[#132920]/95 to-[#0C1511]/95 shadow-[0_0_0_1px_rgba(16,185,129,0.22),0_18px_48px_rgba(16,185,129,0.16)]'
            : 'border-white/[0.09] bg-gradient-to-b from-[#141F1B]/90 to-[#0C1210]/95 shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
        }`}
      >
        <div>
          {/* Team Header + Simplified Gato Counter */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: swatchHex }}
              />
              <h2 className="font-display truncate text-xl font-bold text-[#F8FAFC]">
                {team.name}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Cat className="h-4 w-4 text-[#34D399]" />
              <motion.span
                key={team.gatos}
                initial={{ scale: 1.2, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-lg font-bold leading-none tabular-nums text-[#F8FAFC]"
              >
                {team.gatos}
              </motion.span>
              <button
                type="button"
                disabled={isFinished || team.gatos <= 0}
                onClick={() => onAdjustGato(team.id, -1)}
                aria-label={`Remover 1 gato de ${team.name}`}
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.14] bg-white/[0.06] text-[#E2E8F0] transition-transform hover:bg-white/[0.13] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isFinished}
                onClick={() => onAdjustGato(team.id, 1)}
                aria-label={`Adicionar 1 gato para ${team.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#10B981] text-[#052E16] transition-transform hover:bg-[#34D399] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Points Display */}
          <div className="mt-5 flex items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-2.5">
              <motion.span
                key={team.points}
                initial={{ scale: 1.08, opacity: 0.75 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[clamp(3rem,6vw,4.5rem)] font-bold leading-none tracking-tight tabular-nums text-[#F8FAFC]"
              >
                {team.points}
              </motion.span>
              <span className="text-sm font-medium text-[#94A39B]">pontos</span>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#94A39B]">
              {isPointsToGato ? `${gatoProgress}/${perGato} pts` : `${progress}%`}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: barHex }}
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          {/* Quick Points Buttons */}
          <div className="mt-5">
            <div
              className={`grid gap-2 ${
                match.config.quickPointValues.length === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {match.config.quickPointValues.map((val) => (
                <button
                  key={val}
                  type="button"
                  disabled={isFinished}
                  onClick={() => onAddPoints(team.id, val)}
                  className={`min-h-[52px] rounded-xl text-base font-bold tabular-nums shadow-[0_4px_14px_rgba(0,0,0,0.28)] transition-transform active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${quickBtnColor}`}
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {!isFinished && hasQueue && (
            <div className="mt-4 flex justify-end border-t border-white/[0.08] pt-3">
              <button
                type="button"
                onClick={() => handleRequestTeamExit(team.id)}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#F87171]/55 hover:bg-[#EF4444]/15 hover:text-[#FCA5A5]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Perdeu · Sair para a fila
              </button>
            </div>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Match Summary Header */}
      <section className="flex flex-col gap-4 border-b border-white/[0.09] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#34D399]">
            {isFinished ? 'Partida finalizada' : 'Partida em andamento'} ·{' '}
            {match.teams.length} equipes · {headerMetaLabel} ·{' '}
            {getGatoRuleSummary(match.config)}
          </p>
          <h1 className="font-display mt-1 truncate text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
            Placar geral
          </h1>
        </div>

        {/* Key Indicators Strip */}
        <div className="grid grid-cols-3 gap-6 sm:flex sm:items-end sm:gap-8">
          <div>
            <p className="text-xs text-[#94A39B]">Rodada</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#F8FAFC]">
              {formatRoundNumber(match.currentRound)}
              {match.config.maxRounds > 0 && (
                <span className="text-sm font-normal text-[#94A39B]">
                  /{formatRoundNumber(match.config.maxRounds)}
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#94A39B]">Diferença</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#F8FAFC]">
              {leaderInfo.diff}
              <span className="ml-1 text-xs font-normal text-[#94A39B]">
                {leaderInfo.unit}
              </span>
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#94A39B]">
              {isFinished ? 'Resultado' : 'Líder atual'}
            </p>
            <p className="font-display truncate text-xl font-bold text-[#34D399]">
              {isFinished ? winnerLabel : leaderInfo.label}
            </p>
          </div>
        </div>
      </section>

      {/* Finished Banner when modal dismissed */}
      {isFinished && winnerDismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#10B981]/35 bg-[#10B981]/12 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#F8FAFC]">
            <Trophy className="h-4 w-4 text-[#34D399]" />
            <span>
              Resultado: <strong>{winnerLabel}</strong>
              {match.winReason ? ` · ${match.winReason}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReopenMatch}
              className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#10B981]/40 bg-white/[0.06] px-3 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/15"
            >
              Reabrir placar
            </button>
            <button
              type="button"
              onClick={onReset}
              className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#10B981] px-3 text-xs font-semibold text-[#052E16] hover:bg-[#34D399]"
            >
              Resetar
            </button>
          </div>
        </div>
      )}

      {/* Add Team Control */}
      {!isFinished && match.teams.length < MAX_TEAMS && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={openAddTeamModal}
            className="flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#10B981]/45 bg-[#10B981]/10 px-4 text-xs font-semibold text-[#34D399] backdrop-blur-sm transition-colors hover:bg-[#10B981] hover:text-[#052E16]"
          >
            <Plus className="h-3.5 w-3.5" />
            Equipes
          </button>
        </div>
      )}

      {/* Active Table Teams (Always 2) */}
      <div className={`grid gap-5 lg:gap-6 ${gridClass}`}>
        {activeTeams.map((team) => renderTeamPanel(team))}
      </div>

      {/* Waiting Queue */}
      {hasQueue && (
        <section className="rounded-2xl border border-white/[0.09] bg-[#0F1714]/85 p-4 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
              Fila de espera ({queuedTeams.length})
            </h2>
            <span className="text-xs text-[#94A39B]">
              {isFinished
                ? 'Entram quando uma equipe perde e sai'
                : 'Toque em uma equipe para colocá-la na mesa'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {queuedTeams.map((team, idx) => (
              <button
                key={team.id}
                type="button"
                disabled={isFinished}
                onClick={() => setSelectedQueueTeamId(team.id)}
                className="flex min-h-[42px] items-center gap-2 rounded-xl border border-white/[0.10] bg-white/[0.045] px-3.5 py-2 text-left transition-colors hover:border-[#10B981]/55 hover:bg-[#10B981]/12 active:scale-[0.98] disabled:cursor-default disabled:hover:border-white/[0.10] disabled:hover:bg-white/[0.045]"
              >
                <span className="font-mono text-xs font-semibold text-[#94A39B]">
                  {idx + 1}ª
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      team.color === 'ink'
                        ? '#E2E8F0'
                        : TEAM_COLORS[team.color].swatch,
                  }}
                />
                <span className="text-sm font-medium text-[#F8FAFC]">
                  {team.name}
                </span>
                <span className="ml-1 inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#34D399]">
                  <Cat className="h-3.5 w-3.5" />
                  {team.gatos}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Encerrar jogos — below Waiting Queue */}
      {!isFinished && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowFinishConfirm(true)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#F87171]/35 bg-[#EF4444]/10 px-6 text-sm font-semibold text-[#FCA5A5] backdrop-blur-sm transition-colors hover:border-[#F87171]/60 hover:bg-[#EF4444]/20 active:scale-[0.99] sm:w-auto"
          >
            <Flag className="h-4 w-4" />
            Encerrar jogos
          </button>
        </div>
      )}

      {/* Add Team Mid-Game Dialog */}
      <AnimatePresence>
        {showAddTeamDialog && (
          <div
            className="no-print fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddTeamDialog(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleConfirmAddTeam}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.10] bg-gradient-to-b from-[#131E1A] to-[#0C1210] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  Adicionar equipe
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddTeamDialog(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#94A39B] hover:bg-white/[0.08] hover:text-[#F8FAFC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="add-team-name"
                  className="block text-xs font-medium text-[#CBD5E1]"
                >
                  Nome da equipe
                </label>
                <input
                  id="add-team-name"
                  type="text"
                  maxLength={40}
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/[0.12] bg-white/[0.05] px-3.5 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div className="mt-4">
                <span className="block text-xs font-medium text-[#CBD5E1]">
                  Cor ({TEAM_COLORS[newTeamColor].label})
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TEAM_COLOR_LIST.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setNewTeamColor(opt.key)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                        newTeamColor === opt.key
                          ? 'border-white'
                          : opt.key === 'ink'
                            ? 'border-white/25'
                            : 'border-transparent'
                      }`}
                      style={{ backgroundColor: opt.swatch }}
                    >
                      {newTeamColor === opt.key && (
                        <Check className="h-4 w-4 text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddTeamDialog(false)}
                  className="min-h-[44px] rounded-xl border border-white/[0.14] px-4 text-sm font-medium text-[#E2E8F0] hover:bg-white/[0.08]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#10B981] px-5 text-sm font-semibold text-[#052E16] hover:bg-[#34D399]"
                >
                  Adicionar
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>



      {/* Winner Modal */}
      <AnimatePresence>
        {showWinnerModal && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-[3px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#10B981]/30 bg-gradient-to-b from-[#13241C] to-[#0B110E] p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.6)] sm:p-7"
            >
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setDismissedWinKey(currentWinKey)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-[#94A39B] hover:bg-white/[0.08] hover:text-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#10B981]/18 text-[#34D399]">
                <Trophy className="h-7 w-7" />
              </div>

              <p className="mt-4 text-xs font-medium text-[#34D399]">
                Fim de partida
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[#F8FAFC]">
                {hasSingleWinner ? `Vitória de ${winnerLabel}` : winnerLabel}
              </h2>
              {match.winReason && (
                <p className="mt-1 text-sm text-[#94A39B]">{match.winReason}</p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-4 border-y border-white/[0.09] py-4 tabular-nums">
                {match.teams.map((t) => (
                  <div key={t.id}>
                    <p className="truncate text-xs font-medium text-[#94A39B]">
                      {t.name}
                    </p>
                    {isPointsToGatoMode ? (
                      <>
                        <p className="font-display text-3xl font-bold text-[#F8FAFC]">
                          {t.gatos}
                        </p>
                        <p className="text-xs text-[#94A39B]">
                          {t.gatos === 1 ? 'gato' : 'gatos'} · {t.points} pts
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-display text-3xl font-bold text-[#F8FAFC]">
                          {t.points}
                        </p>
                        <p className="text-xs text-[#94A39B]">
                          {t.gatos} gato(s)
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onReset}
                  className="min-h-[48px] rounded-xl bg-[#10B981] px-4 text-sm font-semibold text-[#052E16] hover:bg-[#34D399]"
                >
                  Resetar
                </button>
                <button
                  type="button"
                  onClick={onShare}
                  className="min-h-[48px] rounded-xl border border-white/[0.14] bg-white/[0.06] px-4 text-sm font-semibold text-[#F8FAFC] hover:bg-white/[0.12]"
                >
                  Compartilhar
                </button>
              </div>
              <div className="mt-3 flex items-center justify-center gap-5 text-xs">
                <button
                  type="button"
                  onClick={() => setDismissedWinKey(currentWinKey)}
                  className="font-medium text-[#94A39B] hover:text-[#F8FAFC]"
                >
                  Revisar placar
                </button>
                <button
                  type="button"
                  onClick={onGoHistory}
                  className="font-medium text-[#34D399] hover:underline"
                >
                  Ir para histórico
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>



      {/* Choose Which Queued Team Enters */}
      <AnimatePresence>
        {showChooseEnteringModal && effectiveExitLoserTeam && (
          <div
            className="no-print fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseEnteringModal}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.10] bg-gradient-to-b from-[#131E1A] to-[#0C1210] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#34D399]">
                    {pendingExit
                      ? `${pendingExit.winnerName} venceu`
                      : 'Troca na mesa'}
                  </p>
                  <h3 className="font-display mt-0.5 text-lg font-semibold text-[#F8FAFC]">
                    Quem entra para jogar?
                  </h3>
                  <p className="mt-1 text-xs text-[#94A39B]">
                    <strong className="text-[#E2E8F0]">
                      {effectiveExitLoserTeam.name}
                    </strong>{' '}
                    sai para o fim da fila. Escolha qual equipe entra na mesa:
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={handleCloseEnteringModal}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#94A39B] hover:bg-white/[0.08] hover:text-[#F8FAFC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {queuedTeams.map((qTeam, idx) => (
                  <button
                    key={qTeam.id}
                    type="button"
                    onClick={() => handleConfirmEnteringTeam(qTeam.id)}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-white/[0.10] bg-white/[0.045] px-4 py-3 text-left transition-colors hover:border-[#10B981] hover:bg-[#10B981]/14 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#94A39B]">
                        {idx + 1}ª
                      </span>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            qTeam.color === 'ink'
                              ? '#E2E8F0'
                              : TEAM_COLORS[qTeam.color].swatch,
                        }}
                      />
                      <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                        {qTeam.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#34D399]">
                        <Cat className="h-3.5 w-3.5" />
                        {qTeam.gatos}
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#94A39B]" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleCloseEnteringModal}
                  className="min-h-[40px] rounded-xl border border-white/[0.14] px-4 text-xs font-medium text-[#E2E8F0] hover:bg-white/[0.08]"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Choose Which Active Team Exits When Tapping a Queued Team */}
      <AnimatePresence>
        {showReplaceActiveModal && selectedQueueTeam && (
          <div
            className="no-print fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedQueueTeamId(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.10] bg-gradient-to-b from-[#131E1A] to-[#0C1210] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#34D399]">
                    Entrada direta da fila
                  </p>
                  <h3 className="font-display mt-0.5 text-lg font-semibold text-[#F8FAFC]">
                    Colocar {selectedQueueTeam.name} na mesa
                  </h3>
                  <p className="mt-1 text-xs text-[#94A39B]">
                    Qual equipe sai da mesa para o fim da fila?
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={() => setSelectedQueueTeamId(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#94A39B] hover:bg-white/[0.08] hover:text-[#F8FAFC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {activeTeams.map((aTeam) => (
                  <button
                    key={aTeam.id}
                    type="button"
                    onClick={() => handleConfirmReplaceActive(aTeam.id)}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-white/[0.10] bg-white/[0.045] px-4 py-3 text-left transition-colors hover:border-[#F87171]/60 hover:bg-[#EF4444]/14 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            aTeam.color === 'ink'
                              ? '#E2E8F0'
                              : TEAM_COLORS[aTeam.color].swatch,
                        }}
                      />
                      <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                        {aTeam.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-medium text-[#FCA5A5]">
                        Sai
                      </span>
                      <LogOut className="h-4 w-4 text-[#FCA5A5]" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedQueueTeamId(null)}
                  className="min-h-[40px] rounded-xl border border-white/[0.14] px-4 text-xs font-medium text-[#E2E8F0] hover:bg-white/[0.08]"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={showFinishConfirm}
        title="Encerrar jogos?"
        description="A sessão será finalizada e salva no histórico com a contagem acumulada de gatos de todas as equipes."
        confirmLabel="Encerrar jogos"
        destructive
        onConfirm={() => {
          setShowFinishConfirm(false);
          onFinishMatch();
        }}
        onCancel={() => setShowFinishConfirm(false)}
      />

      {/* Quiet hint for title accessibility */}
      <span className="sr-only">{getMatchTitle(match)}</span>
    </div>
  );
}
