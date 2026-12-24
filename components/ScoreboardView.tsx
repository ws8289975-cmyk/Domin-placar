'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Cat,
  Check,
  Flag,
  LogOut,
  Plus,
  Trophy,
  X,
} from 'lucide-react';
import {
  getActiveTeams,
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
    const swatchHex = isInk ? '#F3ECE2' : preset.swatch;
    const barHex = isInk ? '#E6DACB' : preset.barHex;
    const quickBtnColor = isInk
      ? 'bg-[#F5EFE6] hover:bg-white text-[#1A0E09]'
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
            ? 'border-[#F5B951]/60 bg-gradient-to-b from-[#2A180E]/86 to-[#140A06]/92 shadow-[0_0_0_1px_rgba(245,185,81,0.26),0_18px_48px_rgba(0,0,0,0.58)]'
            : 'border-[#F5D7A8]/16 bg-gradient-to-b from-[#1A0E0A]/82 to-[#0F0805]/90 shadow-[0_14px_40px_rgba(0,0,0,0.55)]'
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
              <h2 className="font-display truncate text-xl font-bold text-[#FAF4EC] [text-shadow:0_1px_6px_rgba(0,0,0,0.45)]">
                {team.name}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Cat className="h-4 w-4 text-[#F5C15D]" />
              <motion.span
                key={team.gatos}
                initial={{ scale: 1.2, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-lg font-bold leading-none tabular-nums text-[#FAF4EC]"
              >
                {team.gatos}
              </motion.span>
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
                className="font-display text-[clamp(3rem,6vw,4.5rem)] font-bold leading-none tracking-tight tabular-nums text-[#FAF4EC] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)]"
              >
                {team.points}
              </motion.span>
              <span className="text-sm font-medium text-[#CBBBA8]">pontos</span>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#CBBBA8]">
              {isPointsToGato ? `${gatoProgress}/${perGato} pts` : `${progress}%`}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.11]">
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
                  className={`min-h-[52px] rounded-xl text-base font-bold tabular-nums shadow-[0_4px_14px_rgba(0,0,0,0.36)] transition-transform active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C15D] ${quickBtnColor}`}
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {!isFinished && hasQueue && (
            <div className="mt-4 flex justify-end border-t border-[#F5D7A8]/14 pt-3">
              <button
                type="button"
                onClick={() => handleRequestTeamExit(team.id)}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#F5D7A8]/20 bg-white/[0.06] px-3 text-xs font-medium text-[#EDE3D6] transition-colors hover:border-[#F87171]/60 hover:bg-[#991B1B]/30 hover:text-[#FEE2E2]"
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
      <section className="border-b border-[#F5D7A8]/22 pb-5">
        <h1 className="font-display truncate text-2xl font-bold tracking-tight text-[#FAF4EC] [text-shadow:0_2px_12px_rgba(0,0,0,0.72)] sm:text-3xl">
          Placar geral
        </h1>
      </section>

      {/* Finished Banner when modal dismissed */}
      {isFinished && winnerDismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5B951]/45 bg-[#23140B]/85 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#FAF4EC]">
            <Trophy className="h-4 w-4 text-[#F5C15D]" />
            <span>
              Resultado: <strong>{winnerLabel}</strong>
              {match.winReason ? ` · ${match.winReason}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReopenMatch}
              className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#F5B951]/45 bg-white/[0.07] px-3 text-xs font-semibold text-[#F5C15D] hover:bg-[#F5B951]/15"
            >
              Reabrir placar
            </button>
            <button
              type="button"
              onClick={onReset}
              className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#E5A93C] px-3 text-xs font-semibold text-[#1C0F06] hover:bg-[#F5C15D]"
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
            className="flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F5B951]/55 bg-[#1B0F0A]/78 px-4 text-xs font-semibold text-[#F5C15D] shadow-[0_4px_16px_rgba(0,0,0,0.35)] backdrop-blur-md transition-colors hover:bg-[#E5A93C] hover:text-[#1C0F06]"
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
        <section className="rounded-2xl border border-[#F5D7A8]/16 bg-[#170C08]/82 p-4 shadow-[0_10px_34px_rgba(0,0,0,0.48)] backdrop-blur-md sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold text-[#FAF4EC]">
              Fila de espera ({queuedTeams.length})
            </h2>
            <span className="text-xs text-[#CBBBA8]">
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
                className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#F5D7A8]/18 bg-[#24130D]/75 px-3.5 py-2 text-left transition-colors hover:border-[#F5B951]/65 hover:bg-[#3A2113]/85 active:scale-[0.98] disabled:cursor-default disabled:hover:border-[#F5D7A8]/18 disabled:hover:bg-[#24130D]/75"
              >
                <span className="font-mono text-xs font-semibold text-[#CBBBA8]">
                  {idx + 1}ª
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      team.color === 'ink'
                        ? '#F3ECE2'
                        : TEAM_COLORS[team.color].swatch,
                  }}
                />
                <span className="text-sm font-medium text-[#FAF4EC]">
                  {team.name}
                </span>
                <span className="ml-1 inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#F5C15D]">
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
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#F87171]/45 bg-[#2A0B0B]/70 px-6 text-sm font-semibold text-[#FECACA] shadow-[0_6px_20px_rgba(0,0,0,0.4)] backdrop-blur-md transition-colors hover:border-[#FCA5A5]/75 hover:bg-[#7F1D1D]/60 active:scale-[0.99] sm:w-auto"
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
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#F5D7A8]/20 bg-gradient-to-b from-[#21120C] to-[#120906] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#FAF4EC]">
                  Adicionar equipe
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddTeamDialog(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#CBBBA8] hover:bg-white/[0.08] hover:text-[#FAF4EC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="add-team-name"
                  className="block text-xs font-medium text-[#E5D7C5]"
                >
                  Nome da equipe
                </label>
                <input
                  id="add-team-name"
                  type="text"
                  maxLength={40}
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#F5D7A8]/18 bg-white/[0.06] px-3.5 py-2 text-sm text-[#FAF4EC] placeholder:text-[#9E8C79] focus:border-[#F5B951] focus:outline-none"
                />
              </div>

              <div className="mt-4">
                <span className="block text-xs font-medium text-[#E5D7C5]">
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
                          ? 'border-[#FAF4EC]'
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
                  className="min-h-[44px] rounded-xl border border-[#F5D7A8]/20 px-4 text-sm font-medium text-[#EDE3D6] hover:bg-white/[0.08]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#E5A93C] px-5 text-sm font-semibold text-[#1C0F06] hover:bg-[#F5C15D]"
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
              className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#F5B951]/40 bg-gradient-to-b from-[#28160E] to-[#120906] p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.68)] sm:p-7"
            >
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setDismissedWinKey(currentWinKey)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-[#CBBBA8] hover:bg-white/[0.08] hover:text-[#FAF4EC]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5B951]/18 text-[#F5C15D]">
                <Trophy className="h-7 w-7" />
              </div>

              <p className="mt-4 text-xs font-medium text-[#F5C15D]">
                Fim de partida
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[#FAF4EC]">
                {hasSingleWinner ? `Vitória de ${winnerLabel}` : winnerLabel}
              </h2>
              {match.winReason && (
                <p className="mt-1 text-sm text-[#CBBBA8]">{match.winReason}</p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-4 border-y border-[#F5D7A8]/16 py-4 tabular-nums">
                {match.teams.map((t) => (
                  <div key={t.id}>
                    <p className="truncate text-xs font-medium text-[#CBBBA8]">
                      {t.name}
                    </p>
                    {isPointsToGatoMode ? (
                      <>
                        <p className="font-display text-3xl font-bold text-[#FAF4EC]">
                          {t.gatos}
                        </p>
                        <p className="text-xs text-[#CBBBA8]">
                          {t.gatos === 1 ? 'gato' : 'gatos'} · {t.points} pts
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-display text-3xl font-bold text-[#FAF4EC]">
                          {t.points}
                        </p>
                        <p className="text-xs text-[#CBBBA8]">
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
                  className="min-h-[48px] rounded-xl bg-[#E5A93C] px-4 text-sm font-semibold text-[#1C0F06] hover:bg-[#F5C15D]"
                >
                  Resetar
                </button>
                <button
                  type="button"
                  onClick={onShare}
                  className="min-h-[48px] rounded-xl border border-[#F5D7A8]/20 bg-white/[0.06] px-4 text-sm font-semibold text-[#FAF4EC] hover:bg-white/[0.12]"
                >
                  Compartilhar
                </button>
              </div>
              <div className="mt-3 flex items-center justify-center gap-5 text-xs">
                <button
                  type="button"
                  onClick={() => setDismissedWinKey(currentWinKey)}
                  className="font-medium text-[#CBBBA8] hover:text-[#FAF4EC]"
                >
                  Revisar placar
                </button>
                <button
                  type="button"
                  onClick={onGoHistory}
                  className="font-medium text-[#F5C15D] hover:underline"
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
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#F5D7A8]/20 bg-gradient-to-b from-[#21120C] to-[#120906] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#F5C15D]">
                    {pendingExit
                      ? `${pendingExit.winnerName} venceu`
                      : 'Troca na mesa'}
                  </p>
                  <h3 className="font-display mt-0.5 text-lg font-semibold text-[#FAF4EC]">
                    Quem entra para jogar?
                  </h3>
                  <p className="mt-1 text-xs text-[#CBBBA8]">
                    <strong className="text-[#FAF4EC]">
                      {effectiveExitLoserTeam.name}
                    </strong>{' '}
                    sai para o fim da fila. Escolha qual equipe entra na mesa:
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={handleCloseEnteringModal}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#CBBBA8] hover:bg-white/[0.08] hover:text-[#FAF4EC]"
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
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-[#F5D7A8]/16 bg-white/[0.05] px-4 py-3 text-left transition-colors hover:border-[#F5B951] hover:bg-[#F5B951]/14 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#CBBBA8]">
                        {idx + 1}ª
                      </span>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            qTeam.color === 'ink'
                              ? '#F3ECE2'
                              : TEAM_COLORS[qTeam.color].swatch,
                        }}
                      />
                      <span className="truncate text-sm font-semibold text-[#FAF4EC]">
                        {qTeam.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#F5C15D]">
                        <Cat className="h-3.5 w-3.5" />
                        {qTeam.gatos}
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#CBBBA8]" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleCloseEnteringModal}
                  className="min-h-[40px] rounded-xl border border-[#F5D7A8]/20 px-4 text-xs font-medium text-[#EDE3D6] hover:bg-white/[0.08]"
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
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#F5D7A8]/20 bg-gradient-to-b from-[#21120C] to-[#120906] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#F5C15D]">
                    Entrada direta da fila
                  </p>
                  <h3 className="font-display mt-0.5 text-lg font-semibold text-[#FAF4EC]">
                    Colocar {selectedQueueTeam.name} na mesa
                  </h3>
                  <p className="mt-1 text-xs text-[#CBBBA8]">
                    Qual equipe sai da mesa para o fim da fila?
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={() => setSelectedQueueTeamId(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#CBBBA8] hover:bg-white/[0.08] hover:text-[#FAF4EC]"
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
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-[#F5D7A8]/16 bg-white/[0.05] px-4 py-3 text-left transition-colors hover:border-[#F87171]/60 hover:bg-[#991B1B]/30 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            aTeam.color === 'ink'
                              ? '#F3ECE2'
                              : TEAM_COLORS[aTeam.color].swatch,
                        }}
                      />
                      <span className="truncate text-sm font-semibold text-[#FAF4EC]">
                        {aTeam.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-medium text-[#FECACA]">
                        Sai
                      </span>
                      <LogOut className="h-4 w-4 text-[#FECACA]" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedQueueTeamId(null)}
                  className="min-h-[40px] rounded-xl border border-[#F5D7A8]/20 px-4 text-xs font-medium text-[#EDE3D6] hover:bg-white/[0.08]"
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
