'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cat,
  Eye,
  Play,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatDateTime,
  formatRoundNumber,
  formatTimeOnly,
  getGatoRuleSummary,
  getMatchTitle,
  getMatchWinnerLabel,
  TEAM_COLORS,
} from '@/lib/domino-constants';
import type { Match } from '@/lib/types';
import { ConfirmModal } from './ConfirmModal';

interface HistoryViewProps {
  matches: Match[];
  onContinueMatch: (matchId: string) => void;
  onRematch: (match: Match) => void;
  onDeleteMatch: (matchId: string) => void;
  onShareMatch: (match: Match) => void;
  onNewMatch: () => void;
}

export function HistoryView({
  matches,
  onContinueMatch,
  onRematch,
  onDeleteMatch,
  onShareMatch,
  onNewMatch,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'in_progress' | 'finished'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Match | null>(null);

  const filtered = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return matches.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false;
      if (!query) return true;
      return m.teams.some((t) => t.name.toLowerCase().includes(query));
    });
  }, [matches, filter, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111312] sm:text-3xl dark:text-[#F4F5F4]">
            Histórico de partidas
          </h1>
          <p className="mt-1 text-sm text-[#646B67] dark:text-[#94A099]">
            Consulte partidas anteriores, continue jogos interrompidos ou
            compartilhe os resultados.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewMatch}
          className="flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#15803D] px-4 text-sm font-semibold text-white hover:bg-[#166534] dark:bg-[#16A34A]"
        >
          <Plus className="h-4 w-4" />
          Nova partida
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-xl bg-[#ECECE7] p-1 dark:bg-[#181D1A]">
          {(
            [
              { id: 'all', label: `Todas (${matches.length})` },
              {
                id: 'in_progress',
                label: `Em andamento (${matches.filter((m) => m.status === 'in_progress').length})`,
              },
              {
                id: 'finished',
                label: `Finalizadas (${matches.filter((m) => m.status === 'finished').length})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                filter === item.id
                  ? 'bg-white text-[#111312] shadow-sm dark:bg-[#232B27] dark:text-[#F4F5F4]'
                  : 'text-[#525855] hover:text-[#111312] dark:text-[#94A099] dark:hover:text-[#F4F5F4]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9691]" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por equipe"
            className="min-h-[44px] w-full rounded-xl border border-[#D8D8D2] bg-white pl-10 pr-3.5 text-sm text-[#111312] placeholder-[#8E9691] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 dark:border-[#2A332E] dark:bg-[#141816] dark:text-[#F4F5F4]"
          />
        </div>
      </div>

      {/* Matches List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-10 text-center dark:border-[#242B27] dark:bg-[#141816]">
          <p className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]">
            {matches.length === 0
              ? 'Nenhuma partida salva ainda'
              : 'Nenhuma partida encontrada'}
          </p>
          <p className="mt-1.5 text-sm text-[#646B67] dark:text-[#94A099]">
            {matches.length === 0
              ? 'Todas as suas partidas serão salvas automaticamente aqui no armazenamento local.'
              : 'Tente mudar o filtro ou o termo de busca.'}
          </p>
          {matches.length === 0 && (
            <button
              type="button"
              onClick={onNewMatch}
              className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534] dark:bg-[#16A34A]"
            >
              <Plus className="h-4 w-4" />
              Iniciar primeira partida
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((match) => {
            const winnerLabel =
              match.status === 'finished' ? getMatchWinnerLabel(match) : null;
            const isPointsToGato =
              match.config.gatoRuleMode === 'points_to_gato';
            const metaLabel = isPointsToGato
              ? match.config.gatoWinThreshold > 0
                ? `Meta ${match.config.gatoWinThreshold} gatos`
                : 'Livre'
              : `Meta ${match.config.targetScore} pts`;

            return (
              <article
                key={match.id}
                className="rounded-2xl border border-[#E4E4E0] bg-white p-5 transition-colors hover:border-[#C9C9C2] sm:p-6 dark:border-[#242B27] dark:bg-[#141816] dark:hover:border-[#323C36]"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                      {match.status === 'finished'
                        ? 'Finalizada'
                        : 'Em andamento'}{' '}
                      · {formatDateTime(match.updatedAt)} · {metaLabel} · Rodada{' '}
                      {formatRoundNumber(
                        match.status === 'finished'
                          ? match.rounds.length || match.currentRound
                          : match.currentRound
                      )}
                    </p>
                    <h2 className="font-display mt-1 truncate text-lg font-bold text-[#111312] dark:text-[#F4F5F4]">
                      {getMatchTitle(match)}
                    </h2>
                    {winnerLabel && (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
                        <Trophy className="h-3.5 w-3.5" />
                        {winnerLabel}
                      </p>
                    )}
                  </div>

                  {/* Dynamic Multi-Team Score Readout */}
                  <div className="flex flex-wrap items-center gap-5 tabular-nums">
                    {match.teams.map((team) => {
                      const preset = TEAM_COLORS[team.color];
                      return (
                        <div key={team.id} className="min-w-[68px] text-right">
                          <p
                            className={`truncate text-xs font-semibold ${preset.textLight} ${preset.textDark}`}
                          >
                            {team.name}
                          </p>
                          {isPointsToGato ? (
                            <>
                              <p className="font-display inline-flex items-center justify-end gap-1.5 text-2xl font-bold text-[#111312] dark:text-[#F4F5F4]">
                                <Cat className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />
                                {team.gatos}
                              </p>
                              <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                                {team.points} pts
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-display text-2xl font-bold text-[#111312] dark:text-[#F4F5F4]">
                                {team.points}
                              </p>
                              <p className="inline-flex items-center justify-end gap-1 text-xs text-[#646B67] dark:text-[#8E9B94]">
                                <Cat className="h-3 w-3" />
                                {team.gatos}
                              </p>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ECECE7] pt-4 dark:border-[#1F2622]">
                  {match.status === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => onContinueMatch(match.id)}
                      className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#15803D] px-3.5 text-xs font-semibold text-white hover:bg-[#166534] dark:bg-[#16A34A]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Continuar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedMatch(match)}
                    className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-3.5 text-xs font-semibold text-[#111312] hover:bg-[#F2F2EE] dark:border-[#2A332E] dark:bg-[#1A201D] dark:text-[#F4F5F4] dark:hover:bg-[#242C28]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Detalhes
                  </button>
                  <button
                    type="button"
                    onClick={() => onShareMatch(match)}
                    className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-3.5 text-xs font-semibold text-[#111312] hover:bg-[#F2F2EE] dark:border-[#2A332E] dark:bg-[#1A201D] dark:text-[#F4F5F4] dark:hover:bg-[#242C28]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Compartilhar
                  </button>
                  <button
                    type="button"
                    onClick={() => onRematch(match)}
                    className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-3.5 text-xs font-semibold text-[#111312] hover:bg-[#F2F2EE] dark:border-[#2A332E] dark:bg-[#1A201D] dark:text-[#F4F5F4] dark:hover:bg-[#242C28]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Revanche
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(match)}
                    className="ml-auto flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] dark:text-[#F87171] dark:hover:bg-[#2D1616]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Match Detail Modal */}
      <AnimatePresence>
        {selectedMatch && (
          <div
            className="no-print fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMatch(null)}
              className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E0] bg-white shadow-2xl dark:border-[#242B27] dark:bg-[#141816]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E0] p-5 dark:border-[#242B27]">
                <div className="min-w-0">
                  <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                    {formatDateTime(selectedMatch.createdAt)} ·{' '}
                    {getGatoRuleSummary(selectedMatch.config)}
                  </p>
                  <h2 className="font-display mt-0.5 truncate text-xl font-bold text-[#111312] dark:text-[#F4F5F4]">
                    {getMatchTitle(selectedMatch)}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMatch(null)}
                  aria-label="Fechar detalhes"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#646B67] hover:bg-[#F2F2EE] dark:hover:bg-[#1F2522]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-5">
                <div className="grid grid-cols-2 gap-4 border-b border-[#ECECE7] pb-5 tabular-nums sm:grid-cols-3 dark:border-[#242B27]">
                  {selectedMatch.teams.map((team, idx) => (
                    <div key={team.id}>
                      <p className="text-xs font-medium text-[#646B67] dark:text-[#8E9B94]">
                        Equipe {idx + 1}
                      </p>
                      <p className="font-display truncate text-lg font-bold text-[#111312] dark:text-[#F4F5F4]">
                        {team.name}
                      </p>
                      {selectedMatch.config.gatoRuleMode ===
                      'points_to_gato' ? (
                        <>
                          <p className="font-display mt-1 text-3xl font-bold text-[#111312] dark:text-[#F4F5F4]">
                            {team.gatos}{' '}
                            <span className="text-xs font-normal text-[#646B67]">
                              {team.gatos === 1 ? 'gato' : 'gatos'}
                            </span>
                          </p>
                          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                            {team.points} pts
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-display mt-1 text-3xl font-bold text-[#111312] dark:text-[#F4F5F4]">
                            {team.points}{' '}
                            <span className="text-xs font-normal text-[#646B67]">
                              pts
                            </span>
                          </p>
                          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                            {team.gatos} gato(s)
                          </p>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {selectedMatch.rounds.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#111312] dark:text-[#F4F5F4]">
                      Rodadas encerradas
                    </h3>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#ECECE7] text-[#646B67] dark:border-[#242B27]">
                            <th className="py-2 pr-3">Rodada</th>
                            {selectedMatch.teams.map((t) => (
                              <th key={t.id} className="py-2 pr-3">
                                {t.name}
                              </th>
                            ))}
                            <th className="py-2">Observação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECECE7] tabular-nums dark:divide-[#1F2622]">
                          {selectedMatch.rounds.map((r) => (
                            <tr key={r.number}>
                              <td className="py-2 pr-3 font-mono font-semibold">
                                {formatRoundNumber(r.number)}
                              </td>
                              {selectedMatch.teams.map((t) => {
                                const snap = r.teams.find(
                                  (item) => item.teamId === t.id
                                );
                                if (!snap) {
                                  return (
                                    <td
                                      key={t.id}
                                      className="py-2 pr-3 text-[#8E9691]"
                                    >
                                      —
                                    </td>
                                  );
                                }
                                return (
                                  <td key={t.id} className="py-2 pr-3">
                                    {snap.points} (
                                    {snap.deltaPoints >= 0
                                      ? `+${snap.deltaPoints}`
                                      : snap.deltaPoints}
                                    ) · {snap.gatos}g
                                  </td>
                                );
                              })}
                              <td className="py-2 text-[#646B67] dark:text-[#8E9B94]">
                                {r.note || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-display text-sm font-semibold text-[#111312] dark:text-[#F4F5F4]">
                    Lançamentos ({selectedMatch.events.length})
                  </h3>
                  {selectedMatch.events.length === 0 ? (
                    <p className="mt-2 text-xs text-[#646B67] dark:text-[#8E9B94]">
                      Nenhum lançamento registrado nesta partida.
                    </p>
                  ) : (
                    <ul className="mt-2 divide-y divide-[#ECECE7] text-xs dark:divide-[#1F2622]">
                      {selectedMatch.events
                        .slice()
                        .reverse()
                        .map((ev) => {
                          const team = selectedMatch.teams.find(
                            (t) => t.id === ev.teamId
                          );
                          return (
                            <li
                              key={ev.id}
                              className="flex items-center justify-between gap-3 py-2"
                            >
                              <span>
                                R{formatRoundNumber(ev.round)} ·{' '}
                                <strong>{team?.name || 'Equipe'}</strong> —{' '}
                                {ev.label}
                              </span>
                              <span className="shrink-0 tabular-nums text-[#646B67] dark:text-[#8E9B94]">
                                {formatTimeOnly(ev.timestamp)}
                              </span>
                            </li>
                          );
                        })}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E4E0] p-4 dark:border-[#242B27]">
                <button
                  type="button"
                  onClick={() => onShareMatch(selectedMatch)}
                  className="min-h-[42px] rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534] dark:bg-[#16A34A]"
                >
                  Compartilhar / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMatch(null)}
                  className="min-h-[42px] rounded-xl border border-[#D4D4CE] px-4 text-xs font-semibold text-[#111312] dark:border-[#2E3732] dark:text-[#F4F5F4]"
                >
                  Fechar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir partida?"
        description={
          deleteTarget
            ? `A partida "${getMatchTitle(deleteTarget)}" será removida permanentemente do histórico local.`
            : ''
        }
        confirmLabel="Excluir registro"
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteMatch(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
