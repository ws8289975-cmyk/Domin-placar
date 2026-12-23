'use client';

import {
  formatDateTime,
  formatRoundNumber,
  getGatoRuleSummary,
  getMatchLeaderInfo,
  getMatchTitle,
  getMatchWinnerLabel,
} from '@/lib/domino-constants';
import type { Match } from '@/lib/types';

interface PrintReportProps {
  match: Match | null;
  appName: string;
}

export function PrintReport({ match, appName }: PrintReportProps) {
  if (!match) return null;

  const leaderInfo = getMatchLeaderInfo(match);
  const winnerLabel = getMatchWinnerLabel(match);
  const isPointsToGato = match.config.gatoRuleMode === 'points_to_gato';
  const metaText = isPointsToGato
    ? match.config.gatoWinThreshold > 0
      ? `Meta: ${match.config.gatoWinThreshold} gatos`
      : 'Meta: Livre'
    : `Meta: ${match.config.targetScore} pontos`;

  return (
    <div className="print-only mx-auto max-w-3xl bg-white p-6 text-[#111111]">
      <header className="border-b border-black/15 pb-4">
        <p className="text-xs font-medium text-neutral-500">{appName}</p>
        <h1 className="mt-1 text-2xl font-bold">{getMatchTitle(match)}</h1>
        <p className="mt-1 text-xs text-neutral-600">
          Início: {formatDateTime(match.createdAt)} · Atualização:{' '}
          {formatDateTime(match.updatedAt)} · {metaText} ·{' '}
          {getGatoRuleSummary(match.config)}
        </p>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-6 border-b border-black/15 pb-6 sm:grid-cols-3">
        {match.teams.map((team, idx) => (
          <div key={team.id}>
            <p className="text-xs font-medium text-neutral-500">
              Equipe {idx + 1}
            </p>
            <h2 className="text-lg font-bold">{team.name}</h2>
            {isPointsToGato ? (
              <>
                <p className="mt-2 text-4xl font-bold tabular-nums">
                  {team.gatos}{' '}
                  <span className="text-sm font-normal text-neutral-500">
                    {team.gatos === 1 ? 'gato' : 'gatos'}
                  </span>
                </p>
                <p className="mt-1 text-sm tabular-nums text-neutral-700">
                  {team.points} ponto(s) atual(is)
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-4xl font-bold tabular-nums">
                  {team.points}{' '}
                  <span className="text-sm font-normal text-neutral-500">
                    pts
                  </span>
                </p>
                <p className="mt-1 text-sm tabular-nums text-neutral-700">
                  {team.gatos} gato(s) registrado(s)
                </p>
              </>
            )}
          </div>
        ))}
      </section>

      <section className="mt-4 flex flex-wrap gap-8 text-sm">
        <div>
          <span className="text-neutral-500">Status: </span>
          <strong>{winnerLabel}</strong>
        </div>
        <div>
          <span className="text-neutral-500">Diferença: </span>
          <strong className="tabular-nums">
            {leaderInfo.diff}{' '}
            {leaderInfo.unit === 'gatos' ? 'gatos' : 'pontos'}
          </strong>
        </div>
        <div>
          <span className="text-neutral-500">Rodadas: </span>
          <strong className="tabular-nums">
            {formatRoundNumber(match.rounds.length || match.currentRound)}
          </strong>
        </div>
      </section>

      {match.rounds.length > 0 && (
        <section className="mt-6">
          <h3 className="text-base font-semibold">Resumo das rodadas</h3>
          <table className="mt-2 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black/20 text-neutral-600">
                <th className="py-2 pr-3">Rodada</th>
                {match.teams.map((team) => (
                  <th key={team.id} className="py-2 pr-3">
                    {team.name}
                  </th>
                ))}
                <th className="py-2">Observação</th>
              </tr>
            </thead>
            <tbody>
              {match.rounds.map((r) => (
                <tr key={r.number} className="border-b border-black/10">
                  <td className="py-2 pr-3 tabular-nums">
                    {formatRoundNumber(r.number)}
                  </td>
                  {match.teams.map((team) => {
                    const snap = r.teams.find((t) => t.teamId === team.id);
                    if (!snap) {
                      return (
                        <td key={team.id} className="py-2 pr-3 text-neutral-400">
                          —
                        </td>
                      );
                    }
                    return (
                      <td key={team.id} className="py-2 pr-3 tabular-nums">
                        {snap.points} (
                        {snap.deltaPoints >= 0
                          ? `+${snap.deltaPoints}`
                          : snap.deltaPoints}
                        ) · {snap.gatos}g
                      </td>
                    );
                  })}
                  <td className="py-2 text-neutral-600">{r.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {match.events.length > 0 && (
        <section className="mt-6">
          <h3 className="text-base font-semibold">Histórico de lançamentos</h3>
          <ul className="mt-2 divide-y divide-black/10 text-xs">
            {match.events
              .slice()
              .reverse()
              .map((ev) => {
                const team = match.teams.find((t) => t.id === ev.teamId);
                return (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between py-1.5"
                  >
                    <span>
                      R{formatRoundNumber(ev.round)} ·{' '}
                      <strong>{team?.name || 'Equipe'}</strong> — {ev.label}
                    </span>
                    <span className="tabular-nums text-neutral-500">
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </li>
                );
              })}
          </ul>
        </section>
      )}
    </div>
  );
}
