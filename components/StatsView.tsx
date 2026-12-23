'use client';

import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import { computeTeamStats, TEAM_COLORS } from '@/lib/domino-constants';
import type { Match } from '@/lib/types';

interface StatsViewProps {
  matches: Match[];
  isDark: boolean;
  onNewMatch: () => void;
}

export function StatsView({ matches, isDark, onNewMatch }: StatsViewProps) {
  const [selectedTeam, setSelectedTeam] = useState<string>('ALL');

  const teamStats = useMemo(() => computeTeamStats(matches), [matches]);

  const activeTeamStat = useMemo(() => {
    if (selectedTeam === 'ALL') return null;
    return (
      teamStats.find(
        (t) => t.name.toLowerCase() === selectedTeam.toLowerCase()
      ) || null
    );
  }, [teamStats, selectedTeam]);

  const summary = useMemo(() => {
    if (activeTeamStat) {
      return {
        played: activeTeamStat.matchesPlayed,
        wins: activeTeamStat.wins,
        losses: activeTeamStat.losses,
        gatos: activeTeamStat.totalGatos,
        avgPoints: activeTeamStat.avgPoints,
        highest: activeTeamStat.highestScore,
        winRate: activeTeamStat.winRate,
      };
    }

    const finished = matches.filter((m) => m.status === 'finished');
    const totalGatos = matches.reduce(
      (acc, m) => acc + m.teams.reduce((s, t) => s + t.gatos, 0),
      0
    );
    const allScores = matches.flatMap((m) => m.teams.map((t) => t.points));
    const avgPoints =
      allScores.length > 0
        ? Math.round(
            (allScores.reduce((a, b) => a + b, 0) / allScores.length) * 10
          ) / 10
        : 0;
    const highest = allScores.length > 0 ? Math.max(...allScores) : 0;

    return {
      played: matches.length,
      wins: finished.filter((m) => (m.winnerIds?.length || 0) === 1).length,
      losses: finished.filter((m) => (m.winnerIds?.length || 0) !== 1).length,
      gatos: totalGatos,
      avgPoints,
      highest,
      winRate:
        matches.length > 0
          ? Math.round((finished.length / matches.length) * 100)
          : 0,
    };
  }, [activeTeamStat, matches]);

  const teamBarData = useMemo(
    () =>
      teamStats.slice(0, 8).map((t) => ({
        name: t.name.length > 14 ? `${t.name.slice(0, 13)}…` : t.name,
        Vitórias: t.wins,
        Derrotas: t.losses,
        Gatos: t.totalGatos,
      })),
    [teamStats]
  );

  const scoreTrendData = useMemo((): {
    partida: string;
    Maior?: number;
    Média?: number;
    Pontos?: number;
    Gatos?: number;
  }[] => {
    const ordered = matches
      .slice()
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

    if (selectedTeam === 'ALL') {
      return ordered.slice(-12).map((m, idx) => {
        const scores = m.teams.map((t) => t.points);
        const max = scores.length > 0 ? Math.max(...scores) : 0;
        const avg =
          scores.length > 0
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : 0;
        return {
          partida: `P${idx + 1}`,
          Maior: max,
          Média: avg,
        };
      });
    }

    const key = selectedTeam.toLowerCase();
    return ordered
      .filter((m) => m.teams.some((t) => t.name.toLowerCase() === key))
      .slice(-12)
      .map((m, idx) => {
        const team = m.teams.find((t) => t.name.toLowerCase() === key);
        return {
          partida: `P${idx + 1}`,
          Pontos: team?.points ?? 0,
          Gatos: team?.gatos ?? 0,
        };
      });
  }, [matches, selectedTeam]);

  const axisColor = isDark ? '#8E9B94' : '#646B67';
  const gridColor = isDark ? '#242B27' : '#E8E8E3';
  const tooltipBg = isDark ? '#141816' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2E3732' : '#E4E4E0';
  const tooltipText = isDark ? '#F4F5F4' : '#111312';

  if (matches.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111312] sm:text-3xl dark:text-[#F4F5F4]">
            Estatísticas e desempenho
          </h1>
          <p className="mt-1 text-sm text-[#646B67] dark:text-[#94A099]">
            Acompanhe vitórias, derrotas, gatos, médias de pontuação e
            aproveitamento.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-10 text-center dark:border-[#242B27] dark:bg-[#141816]">
          <p className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]">
            Sem dados suficientes ainda
          </p>
          <p className="mt-1.5 text-sm text-[#646B67] dark:text-[#94A099]">
            Inicie e registre sua primeira partida para visualizar gráficos e
            indicadores por equipe.
          </p>
          <button
            type="button"
            onClick={onNewMatch}
            className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534] dark:bg-[#16A34A]"
          >
            <Plus className="h-4 w-4" />
            Nova partida
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111312] sm:text-3xl dark:text-[#F4F5F4]">
            Estatísticas e desempenho
          </h1>
          <p className="mt-1 text-sm text-[#646B67] dark:text-[#94A099]">
            Filtre por equipe para consultar vitórias, derrotas, gatos e
            evolução nas partidas.
          </p>
        </div>

        <div className="sm:w-64">
          <label htmlFor="stats-team-filter" className="sr-only">
            Filtrar por equipe
          </label>
          <select
            id="stats-team-filter"
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-[#D8D8D2] bg-white px-3.5 py-2 text-sm font-medium text-[#111312] focus:border-[#15803D] focus:outline-none dark:border-[#2A332E] dark:bg-[#141816] dark:text-[#F4F5F4]"
          >
            <option value="ALL">Todas as equipes</option>
            {teamStats.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name} ({t.matchesPlayed})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-4 dark:border-[#242B27] dark:bg-[#141816]">
          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">Partidas</p>
          <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#111312] dark:text-[#F4F5F4]">
            {summary.played}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-4 dark:border-[#242B27] dark:bg-[#141816]">
          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
            {activeTeamStat ? 'Vitórias' : 'Concluídas'}
          </p>
          <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#15803D] dark:text-[#4ADE80]">
            {summary.wins}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-4 dark:border-[#242B27] dark:bg-[#141816]">
          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
            {activeTeamStat ? 'Derrotas' : 'Empates'}
          </p>
          <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#111312] dark:text-[#F4F5F4]">
            {summary.losses}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-4 dark:border-[#242B27] dark:bg-[#141816]">
          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
            Total de gatos
          </p>
          <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#111312] dark:text-[#F4F5F4]">
            {summary.gatos}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-4 dark:border-[#242B27] dark:bg-[#141816]">
          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
            Média / partida
          </p>
          <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#111312] dark:text-[#F4F5F4]">
            {summary.avgPoints}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-4 dark:border-[#242B27] dark:bg-[#141816]">
          <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
            {activeTeamStat ? 'Aproveitamento' : 'Maior placar'}
          </p>
          <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#111312] dark:text-[#F4F5F4]">
            {activeTeamStat ? `${summary.winRate}%` : summary.highest}
          </p>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
          <h2 className="font-display text-base font-semibold text-[#111312] dark:text-[#F4F5F4]">
            Vitórias, derrotas e gatos por equipe
          </h2>
          <p className="mt-0.5 text-xs text-[#646B67] dark:text-[#8E9B94]">
            Comparativo geral das equipes registradas
          </p>
          <div className="mt-5 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={teamBarData}
                margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    color: tooltipText,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="Vitórias"
                  fill={isDark ? '#22C55E' : '#15803D'}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Derrotas"
                  fill={isDark ? '#52525B' : '#18181B'}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Gatos"
                  fill={isDark ? '#A3E635' : '#65A30D'}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
          <h2 className="font-display text-base font-semibold text-[#111312] dark:text-[#F4F5F4]">
            Evolução da pontuação
          </h2>
          <p className="mt-0.5 text-xs text-[#646B67] dark:text-[#8E9B94]">
            {selectedTeam === 'ALL'
              ? 'Maior placar e média das últimas 12 partidas'
              : `Desempenho de ${selectedTeam} nas últimas partidas`}
          </p>
          <div className="mt-5 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={scoreTrendData}
                margin={{ top: 8, right: 12, left: -14, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                  dataKey="partida"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    color: tooltipText,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {selectedTeam === 'ALL' ? (
                  <>
                    <Line
                      type="monotone"
                      dataKey="Maior"
                      stroke={isDark ? '#22C55E' : '#15803D'}
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Média"
                      stroke={isDark ? '#E4E4E7' : '#18181B'}
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </>
                ) : (
                  <>
                    <Line
                      type="monotone"
                      dataKey="Pontos"
                      stroke={isDark ? '#22C55E' : '#15803D'}
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Gatos"
                      stroke={isDark ? '#E4E4E7' : '#18181B'}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Ranking Table */}
      <section className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
        <h2 className="font-display text-base font-semibold text-[#111312] dark:text-[#F4F5F4]">
          Desempenho por equipe
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4E4E0] text-xs text-[#646B67] dark:border-[#242B27] dark:text-[#8E9B94]">
                <th className="py-2.5 pr-4 font-medium">Equipe</th>
                <th className="py-2.5 pr-4 text-right font-medium">Jogos</th>
                <th className="py-2.5 pr-4 text-right font-medium">Vitórias</th>
                <th className="py-2.5 pr-4 text-right font-medium">Derrotas</th>
                <th className="py-2.5 pr-4 text-right font-medium">Gatos</th>
                <th className="py-2.5 pr-4 text-right font-medium">Média</th>
                <th className="py-2.5 pr-4 text-right font-medium">Máx.</th>
                <th className="py-2.5 text-right font-medium">Aproveit.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE7] tabular-nums dark:divide-[#1F2622]">
              {teamStats.map((stat) => (
                <tr
                  key={stat.name}
                  className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
                >
                  <td className="py-3 pr-4 font-semibold text-[#111312] dark:text-[#F4F5F4]">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: TEAM_COLORS[stat.color].swatch,
                        }}
                      />
                      <span className="truncate">{stat.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right">{stat.matchesPlayed}</td>
                  <td className="py-3 pr-4 text-right font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    {stat.wins}
                  </td>
                  <td className="py-3 pr-4 text-right">{stat.losses}</td>
                  <td className="py-3 pr-4 text-right">{stat.totalGatos}</td>
                  <td className="py-3 pr-4 text-right">{stat.avgPoints}</td>
                  <td className="py-3 pr-4 text-right">{stat.highestScore}</td>
                  <td className="py-3 text-right font-semibold">
                    {stat.winRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
