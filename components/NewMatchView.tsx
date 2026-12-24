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
  GATO_RULE_OPTIONS,
  GATO_WIN_PRESETS,
  generateId,
  getNextTeamColor,
  getNextTeamLabel,
  TARGET_SCORE_PRESETS,
  TEAM_COLOR_LIST,
  TEAM_COLORS,
} from '@/lib/domino-constants';
import type {
  AppSettings,
  FavoriteTeam,
  GatoAppliesTo,
  GatoRuleMode,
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

  // Target & rounds
  const isDefaultPreset = (TARGET_SCORE_PRESETS as readonly number[]).includes(
    settings.defaultTargetScore
  );
  const [targetMode, setTargetMode] = useState<'preset' | 'custom'>(
    isDefaultPreset ? 'preset' : 'custom'
  );
  const [targetScore, setTargetScore] = useState<number>(
    settings.defaultTargetScore
  );
  const [customTargetInput, setCustomTargetInput] = useState<string>(
    String(settings.defaultTargetScore)
  );
  const [maxRounds, setMaxRounds] = useState<number>(settings.defaultMaxRounds);

  // Gato rules
  const [gatoRuleMode, setGatoRuleMode] = useState<GatoRuleMode>(
    settings.defaultGatoRuleMode
  );
  const [pointsPerGato, setPointsPerGato] = useState<number>(
    settings.defaultPointsPerGato || 4
  );
  const [gatoPointsValue, setGatoPointsValue] = useState<number>(
    settings.defaultGatoPointsValue
  );
  const [gatoAppliesTo, setGatoAppliesTo] = useState<GatoAppliesTo>(
    settings.defaultGatoAppliesTo
  );
  const [gatoWinThreshold, setGatoWinThreshold] = useState<number>(
    settings.defaultGatoWinThreshold
  );
  const isDefaultGatoPreset =
    settings.defaultGatoWinThreshold === 0 ||
    (GATO_WIN_PRESETS as readonly number[]).includes(
      settings.defaultGatoWinThreshold
    );
  const [gatoTargetMode, setGatoTargetMode] = useState<'preset' | 'custom'>(
    isDefaultGatoPreset ? 'preset' : 'custom'
  );

  // Quick point buttons
  const [quickPointsText, setQuickPointsText] = useState<string>(
    settings.quickPointValues.join(', ')
  );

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

    const parsedTarget =
      targetMode === 'custom'
        ? Math.max(10, Math.min(9999, Number(customTargetInput) || 200))
        : targetScore;

    const parsedQuick = quickPointsText
      .split(/[,;\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 500);

    const quickPointValues =
      parsedQuick.length > 0
        ? Array.from(new Set(parsedQuick)).slice(0, 6)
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

    const now = new Date().toISOString();
    const match: Match = {
      id: generateId(),
      status: 'in_progress',
      createdAt: now,
      updatedAt: now,
      config: {
        targetScore: parsedTarget,
        maxRounds: Math.max(0, Math.min(200, Number(maxRounds) || 0)),
        gatoRuleMode,
        pointsPerGato: Math.max(1, Math.min(100, Number(pointsPerGato) || 4)),
        gatoPointsValue: Math.max(
          1,
          Math.min(500, Number(gatoPointsValue) || 4)
        ),
        gatoAppliesTo,
        gatoWinThreshold:
          gatoRuleMode === 'points_to_gato'
            ? Math.max(
                0,
                Math.min(
                  100,
                  Number.isFinite(Number(gatoWinThreshold))
                    ? Math.round(Number(gatoWinThreshold))
                    : 5
                )
              )
            : Math.max(1, Math.min(100, Number(gatoWinThreshold) || 5)),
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#BAE6FD] [text-shadow:0_1px_8px_rgba(0,0,0,0.8)] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.85)] sm:text-3xl">
            Nova partida
          </h1>
          <p className="mt-1 text-sm text-[#CBD5E1] [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            Adicione quantas equipes precisar ({teams.length}/{MAX_TEAMS}) e
            ajuste as regras.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddTeam}
          disabled={teams.length >= MAX_TEAMS}
          className="flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#38BDF8]/65 bg-[#061229]/78 px-4 text-sm font-semibold text-[#7DD3FC] shadow-[0_6px_20px_rgba(0,0,0,0.45)] backdrop-blur-md transition-colors hover:bg-[#0EA5E9] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-4 w-4" />
          Adicionar equipe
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

              <div className="mt-4">
                <span className="block text-xs font-medium text-[#B8CBE8]">
                  Cor ({preset.label})
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TEAM_COLOR_LIST.map((opt) => {
                    const selected = opt.key === team.color;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        title={opt.label}
                        aria-label={`Cor ${opt.label}`}
                        onClick={() =>
                          handleUpdateTeam(team.id, { color: opt.key })
                        }
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform active:scale-95 ${
                          selected
                            ? 'scale-105 border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]'
                            : opt.key === 'ink'
                              ? 'border-white/30 hover:scale-105'
                              : 'border-transparent hover:scale-105'
                        }`}
                        style={{ backgroundColor: opt.swatch }}
                      >
                        {selected && (
                          <Check className="h-4 w-4 text-white drop-shadow" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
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

      {/* Rules */}
      <section className="rounded-2xl border border-[#38BDF8]/25 bg-gradient-to-b from-[#07142C]/82 to-[#040B19]/88 p-5 shadow-[0_14px_38px_rgba(0,0,0,0.52)] backdrop-blur-md sm:p-6">
        <h2 className="font-display text-lg font-semibold text-white">
          Regras de pontuação e gatos
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Target score / gato meta */}
          <div>
            {gatoRuleMode === 'points_to_gato' ? (
              <>
                <span className="block text-xs font-medium text-[#B8CBE8]">
                  Meta de gatos para vencer
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GATO_WIN_PRESETS.map((val) => {
                    const active =
                      gatoTargetMode === 'preset' && gatoWinThreshold === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setGatoTargetMode('preset');
                          setGatoWinThreshold(val);
                        }}
                        className={`min-h-[44px] min-w-[74px] rounded-xl px-4 py-2 text-sm font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-[0_0_16px_rgba(14,165,233,0.4)]'
                            : 'border border-white/[0.15] bg-[#040B1A]/75 text-[#E2E8F0] hover:border-[#38BDF8]'
                        }`}
                      >
                        {val} gatos
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setGatoTargetMode('preset');
                      setGatoWinThreshold(0);
                    }}
                    className={`min-h-[44px] min-w-[74px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      gatoTargetMode === 'preset' && gatoWinThreshold === 0
                        ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-[0_0_16px_rgba(14,165,233,0.4)]'
                        : 'border border-white/[0.15] bg-[#040B1A]/75 text-[#E2E8F0] hover:border-[#38BDF8]'
                    }`}
                  >
                    Livre
                  </button>
                  <button
                    type="button"
                    onClick={() => setGatoTargetMode('custom')}
                    className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      gatoTargetMode === 'custom'
                        ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-[0_0_16px_rgba(14,165,233,0.4)]'
                        : 'border border-white/[0.15] bg-[#040B1A]/75 text-[#E2E8F0] hover:border-[#38BDF8]'
                    }`}
                  >
                    Personalizada
                  </button>
                </div>

                {gatoTargetMode === 'custom' && (
                  <div className="mt-3 max-w-[200px]">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={gatoWinThreshold}
                      onChange={(e) =>
                        setGatoWinThreshold(Number(e.target.value))
                      }
                      className="min-h-[46px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 text-sm font-semibold tabular-nums text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                      placeholder="Ex: 7 (0 = livre)"
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <span className="block text-xs font-medium text-[#B8CBE8]">
                  Pontuação para vencer
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TARGET_SCORE_PRESETS.map((val) => {
                    const active =
                      targetMode === 'preset' && targetScore === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setTargetMode('preset');
                          setTargetScore(val);
                        }}
                        className={`min-h-[44px] min-w-[74px] rounded-xl px-4 py-2 text-sm font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-[0_0_16px_rgba(14,165,233,0.4)]'
                            : 'border border-white/[0.15] bg-[#040B1A]/75 text-[#E2E8F0] hover:border-[#38BDF8]'
                        }`}
                      >
                        {val} pts
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setTargetMode('custom')}
                    className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      targetMode === 'custom'
                        ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-[0_0_16px_rgba(14,165,233,0.4)]'
                        : 'border border-white/[0.15] bg-[#040B1A]/75 text-[#E2E8F0] hover:border-[#38BDF8]'
                    }`}
                  >
                    Personalizada
                  </button>
                </div>

                {targetMode === 'custom' && (
                  <div className="mt-3 max-w-[200px]">
                    <input
                      type="number"
                      min={10}
                      max={9999}
                      value={customTargetInput}
                      onChange={(e) => setCustomTargetInput(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 text-sm font-semibold tabular-nums text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                      placeholder="Ex: 150"
                    />
                  </div>
                )}
              </>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="max-rounds"
                  className="block text-xs font-medium text-[#B8CBE8]"
                >
                  Limite de rodadas (0 = livre)
                </label>
                <input
                  id="max-rounds"
                  type="number"
                  min={0}
                  max={200}
                  value={maxRounds}
                  onChange={(e) => setMaxRounds(Number(e.target.value))}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 text-sm tabular-nums text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                />
              </div>
              <div>
                <label
                  htmlFor="quick-points"
                  className="block text-xs font-medium text-[#B8CBE8]"
                >
                  Botões rápidos de pontos
                </label>
                <input
                  id="quick-points"
                  type="text"
                  value={quickPointsText}
                  onChange={(e) => setQuickPointsText(e.target.value)}
                  placeholder="5, 10, 20, 50"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 font-mono text-sm text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                />
              </div>
            </div>
          </div>

          {/* Gato rules */}
          <div>
            <span className="block text-xs font-medium text-[#B8CBE8]">
              Regra de contagem dos gatos
            </span>
            <div className="mt-2 space-y-2">
              {GATO_RULE_OPTIONS.map((opt) => {
                const active = gatoRuleMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setGatoRuleMode(opt.value)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-[#38BDF8] bg-[#0EA5E9]/16'
                        : 'border-white/[0.14] bg-[#040B1A]/70 hover:border-[#38BDF8]/50'
                    }`}
                  >
                    <p className="text-sm font-semibold text-white">
                      {opt.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#CBD5E1]">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {gatoRuleMode === 'points_to_gato' && (
              <div className="mt-4 max-w-[240px] border-t border-white/[0.12] pt-4">
                <label
                  htmlFor="points-per-gato"
                  className="block text-xs font-medium text-[#B8CBE8]"
                >
                  Pontos para ganhar 1 gato
                </label>
                <input
                  id="points-per-gato"
                  type="number"
                  min={1}
                  max={100}
                  value={pointsPerGato}
                  onChange={(e) => setPointsPerGato(Number(e.target.value))}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 text-sm font-semibold tabular-nums text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                />
                <p className="mt-1.5 text-xs text-[#B8CBE8]">
                  A equipe que fizer {Math.max(1, Number(pointsPerGato) || 4)}{' '}
                  pontos primeiro ganha 1 gato e zera os pontos de todas as
                  equipes.
                </p>
              </div>
            )}

            {gatoRuleMode === 'bonus_points' && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/[0.12] pt-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="gato-points-val"
                    className="block text-xs font-medium text-[#B8CBE8]"
                  >
                    Pontos por gato
                  </label>
                  <input
                    id="gato-points-val"
                    type="number"
                    min={1}
                    max={500}
                    value={gatoPointsValue}
                    onChange={(e) => setGatoPointsValue(Number(e.target.value))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 text-sm tabular-nums text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gato-applies-to"
                    className="block text-xs font-medium text-[#B8CBE8]"
                  >
                    Somar para
                  </label>
                  <select
                    id="gato-applies-to"
                    value={gatoAppliesTo}
                    onChange={(e) =>
                      setGatoAppliesTo(e.target.value as GatoAppliesTo)
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                  >
                    <option value="self" className="bg-[#0B152B] text-white">
                      Própria equipe
                    </option>
                    <option
                      value="opponent"
                      className="bg-[#0B152B] text-white"
                    >
                      Demais equipes
                    </option>
                  </select>
                </div>
              </div>
            )}

            {gatoRuleMode === 'auto_win' && (
              <div className="mt-4 max-w-[220px] border-t border-white/[0.12] pt-4">
                <label
                  htmlFor="gato-win-threshold"
                  className="block text-xs font-medium text-[#B8CBE8]"
                >
                  Quantidade de gatos para vencer
                </label>
                <input
                  id="gato-win-threshold"
                  type="number"
                  min={1}
                  max={100}
                  value={gatoWinThreshold}
                  onChange={(e) => setGatoWinThreshold(Number(e.target.value))}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/[0.16] bg-[#040B1A]/75 px-3.5 py-2 text-sm tabular-nums text-white focus:border-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30"
                />
              </div>
            )}
          </div>
        </div>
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
