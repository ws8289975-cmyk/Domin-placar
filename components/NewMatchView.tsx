'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  generateId,
  getNextTeamColor,
  getNextTeamLabel,
  TEAM_COLORS,
} from '@/lib/domino-constants';
import type {
  AppSettings,
  FavoriteTeam,
  Match,
  TeamColorKey,
} from '@/lib/types';

interface DraftTeam {
  id: string;
  name: string;
  color: TeamColorKey;
}

interface NewMatchViewProps {
  settings: AppSettings;
  favorites: FavoriteTeam[];
  onCreateMatch: (match: Match) => void;
  onSaveFavorite: (team: FavoriteTeam) => void;
  onCancel: () => void;
  onNotify: (message: string) => void;
}

const MAX_TEAMS = 8;

export function NewMatchView({
  settings,
  favorites,
  onCreateMatch,
  onSaveFavorite,
  onCancel,
  onNotify,
}: NewMatchViewProps) {
  const [teams, setTeams] = useState<DraftTeam[]>(() => [
    {
      id: generateId(),
      name: 'Equipe A',
      color: settings.defaultTeamAColor,
    },
    {
      id: generateId(),
      name: 'Equipe B',
      color:
        settings.defaultTeamBColor === settings.defaultTeamAColor
          ? getNextTeamColor([settings.defaultTeamAColor])
          : settings.defaultTeamBColor,
    },
  ]);

  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const handleAddTeam = () => {
    if (teams.length >= MAX_TEAMS) {
      onNotify(`Limite de ${MAX_TEAMS} equipes por partida atingido.`);
      return;
    }
    const nextColor = getNextTeamColor(teams.map((t) => t.color));
    setTeams((prev) => [
      ...prev,
      {
        id: generateId(),
        name: getNextTeamLabel(prev.length),
        color: nextColor,
      },
    ]);
  };

  const handleRemoveTeam = (id: string) => {
    if (teams.length <= 2) return;
    setTeams((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdateTeam = (id: string, partial: Partial<DraftTeam>) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...partial } : t))
    );
  };

  const handleApplyFavorite = (teamId: string, fav: FavoriteTeam) => {
    handleUpdateTeam(teamId, { name: fav.name, color: fav.color });
    onNotify(`Equipe "${fav.name}" carregada.`);
  };

  const handleAddFavoriteAsNewTeam = (fav: FavoriteTeam) => {
    if (teams.length >= MAX_TEAMS) {
      onNotify(`Limite de ${MAX_TEAMS} equipes por partida atingido.`);
      return;
    }
    setTeams((prev) => [
      ...prev,
      {
        id: generateId(),
        name: fav.name,
        color: fav.color,
      },
    ]);
    onNotify(`"${fav.name}" adicionada à partida.`);
  };

  const handleSaveAsFavorite = (team: DraftTeam) => {
    const name = team.name.trim();
    if (!name) {
      onNotify('Informe um nome para salvar nos favoritos.');
      return;
    }
    onSaveFavorite({
      id: generateId(),
      name,
      color: team.color,
      createdAt: new Date().toISOString(),
    });
    setSavedNoticeId(team.id);
    setTimeout(() => setSavedNoticeId(null), 1800);
    onNotify(`"${name}" salva nas equipes favoritas.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const quickPointValues =
      settings.quickPointValues.length > 0
        ? Array.from(new Set(settings.quickPointValues)).slice(0, 6)
        : [1, 2, 4];

    const finalTeams = teams.map((t, idx) => ({
      id: t.id,
      name: t.name.trim() || getNextTeamLabel(idx),
      color: t.color,
      points: 0,
      gatos: 0,
    }));

    const roundStartSnapshots: Record<string, { points: number; gatos: number }> =
      {};
    for (const t of finalTeams) {
      roundStartSnapshots[t.id] = { points: 0, gatos: 0 };
    }

    const gatoRuleMode = settings.defaultGatoRuleMode;
    const now = new Date().toISOString();
    const match: Match = {
      id: generateId(),
      status: 'in_progress',
      createdAt: now,
      updatedAt: now,
      config: {
        targetScore: Math.max(10, settings.defaultTargetScore || 200),
        maxRounds: Math.max(0, Number(settings.defaultMaxRounds) || 0),
        gatoRuleMode,
        pointsPerGato: Math.max(1, Number(settings.defaultPointsPerGato) || 4),
        gatoPointsValue: Math.max(
          1,
          Number(settings.defaultGatoPointsValue) || 4
        ),
        gatoAppliesTo: settings.defaultGatoAppliesTo,
        gatoWinThreshold:
          gatoRuleMode === 'points_to_gato'
            ? Math.max(
                0,
                Math.min(
                  100,
                  Number.isFinite(Number(settings.defaultGatoWinThreshold))
                    ? Math.round(Number(settings.defaultGatoWinThreshold))
                    : 5
                )
              )
            : Math.max(1, Number(settings.defaultGatoWinThreshold) || 5),
        quickPointValues,
      },
      teams: finalTeams,
      activeTeamIds: finalTeams.slice(0, 2).map((t) => t.id),
      queueTeamIds: finalTeams.slice(2).map((t) => t.id),
      duelHistory: [],
      currentRound: 1,
      events: [],
      rounds: [],
      roundStartSnapshots,
    };

    onCreateMatch(match);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#BAE6FD] [text-shadow:0_1px_8px_rgba(0,0,0,0.8)] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar
        </button>
      </div>

      {/* Quick Favorites Bar */}
      {favorites.length > 0 && (
        <section className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-[#CBD5E1] [text-shadow:0_1px_8px_rgba(0,0,0,0.85)]">
            Favoritas (toque para adicionar):
          </span>
          {favorites.map((fav) => (
            <button
              key={fav.id}
              type="button"
              onClick={() => handleAddFavoriteAsNewTeam(fav)}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#38BDF8]/30 bg-[#061229]/78 px-3 py-1 text-xs font-medium text-[#F8FAFC] backdrop-blur-md transition-colors hover:border-[#38BDF8]"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor:
                    fav.color === 'ink'
                      ? '#E2E8F0'
                      : TEAM_COLORS[fav.color].swatch,
                }}
              />
              {fav.name}
              <Plus className="h-3 w-3 text-[#7DD3FC]" />
            </button>
          ))}
        </section>
      )}

      {/* Teams Grid */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {teams.map((team, idx) => {
          const preset = TEAM_COLORS[team.color];
          return (
            <div
              key={team.id}
              className="rounded-2xl border border-[#38BDF8]/25 bg-gradient-to-b from-[#07142C]/82 to-[#040B19]/88 p-5 shadow-[0_14px_38px_rgba(0,0,0,0.52)] backdrop-blur-md sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{
                      backgroundColor:
                        team.color === 'ink' ? '#E2E8F0' : preset.swatch,
                    }}
                  />
                  <h2 className="font-display text-lg font-semibold text-white">
                    {getNextTeamLabel(idx)}
                  </h2>
                  {teams.length > 2 && (
                    <span className="text-xs text-[#93C5FD]">
                      {idx < 2 ? 'Na mesa' : `Fila (${idx - 1}ª)`}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSaveAsFavorite(team)}
                    className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.15] bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-[#38BDF8] hover:text-[#7DD3FC]"
                  >
                    {savedNoticeId === team.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                        Salva
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        Favorita
                      </>
                    )}
                  </button>

                  {teams.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTeam(team.id)}
                      aria-label={`Remover ${team.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-[#EF4444]/20 hover:text-[#FCA5A5]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor={`team-name-${team.id}`}
                  className="block text-xs font-medium text-[#B8CBE8]"
                >
                  Nome da equipe
                </label>
                <input
                  id={`team-name-${team.id}`}
                  type="text"
                  maxLength={40}
                  value={team.name}
                  onChange={(e) =>
                    handleUpdateTeam(team.id, { name: e.target.value })
                  }
                  placeholder={getNextTeamLabel(idx)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2.5 text-sm font-medium text-white placeholder-[#7C93B8] transition-colors focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                />
              </div>

              {favorites.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {favorites.map((fav) => (
                    <button
                      key={fav.id}
                      type="button"
                      onClick={() => handleApplyFavorite(team.id, fav)}
                      className="rounded-md bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#0EA5E9]/25 hover:text-white"
                    >
                      Usar: {fav.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {teams.length < MAX_TEAMS && (
          <button
            type="button"
            onClick={handleAddTeam}
            className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#38BDF8]/45 bg-[#061229]/62 p-6 text-sm font-semibold text-[#BAE6FD] backdrop-blur-md transition-colors hover:border-[#38BDF8] hover:bg-[#0EA5E9]/18 hover:text-white"
          >
            <Plus className="h-6 w-6" />
            <span>Adicionar outra equipe</span>
          </button>
        )}
      </section>

      {/* Bottom Submit Bar */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[52px] rounded-xl border border-white/[0.2] bg-[#061229]/75 px-6 py-3 text-sm font-medium text-[#E2E8F0] backdrop-blur-md transition-colors hover:bg-white/[0.12] hover:text-white"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#7DD3FC]/45 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] px-8 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(14,165,233,0.45)] transition-all hover:from-[#0EA5E9] hover:via-[#38BDF8] hover:to-[#3B82F6] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
        >
          <Play className="h-4 w-4" />
          Iniciar partida ({teams.length} equipes)
        </button>
      </div>
    </form>
  );
}
