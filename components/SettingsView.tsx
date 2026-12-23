'use client';

import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import {
  GATO_RULE_OPTIONS,
  GATO_WIN_PRESETS,
  generateId,
  playFeedbackSound,
  TARGET_SCORE_PRESETS,
  TEAM_COLOR_LIST,
  TEAM_COLORS,
  triggerHaptic,
} from '@/lib/domino-constants';
import { parseBackupJson } from '@/lib/storage';
import type {
  AppSettings,
  FavoriteTeam,
  GatoAppliesTo,
  GatoRuleMode,
  PersistedBackup,
  TeamColorKey,
} from '@/lib/types';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  settings: AppSettings;
  favorites: FavoriteTeam[];
  matchesCount: number;
  onUpdateSettings: (next: AppSettings) => void;
  onSaveFavorite: (team: FavoriteTeam) => void;
  onDeleteFavorite: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (backup: PersistedBackup) => void;
  onClearAllData: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  settings,
  favorites,
  matchesCount,
  onUpdateSettings,
  onSaveFavorite,
  onDeleteFavorite,
  onExportBackup,
  onImportBackup,
  onClearAllData,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [quickInput, setQuickInput] = useState(
    settings.quickPointValues.join(', ')
  );
  const [newFavName, setNewFavName] = useState('');
  const [newFavColor, setNewFavColor] = useState<TeamColorKey>('emerald');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const patch = (partial: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
  };

  const handleSaveQuickPoints = () => {
    const parsed = quickInput
      .split(/[,;\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 500);
    if (parsed.length === 0) {
      onNotify('Informe pelo menos um valor numérico válido.');
      return;
    }
    const unique = Array.from(new Set(parsed)).slice(0, 6);
    patch({ quickPointValues: unique });
    setQuickInput(unique.join(', '));
    onNotify('Botões rápidos atualizados.');
  };

  const handleAddFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFavName.trim();
    if (!name) return;

    onSaveFavorite({
      id: generateId(),
      name,
      color: newFavColor,
      createdAt: new Date().toISOString(),
    });
    setNewFavName('');
    onNotify(`Equipe "${name}" adicionada aos favoritos.`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseBackupJson(content);
      if (!parsed) {
        onNotify('Arquivo de backup inválido. Selecione um .json exportado.');
        return;
      }
      onImportBackup(parsed);
      setQuickInput(parsed.settings.quickPointValues.join(', '));
      onNotify('Backup restaurado com sucesso.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111312] sm:text-3xl dark:text-[#F4F5F4]">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-[#646B67] dark:text-[#94A099]">
          Personalize aparência, sons, regras padrão, equipes favoritas e backup
          no armazenamento local.
        </p>
      </div>

      {/* Appearance & Feedback */}
      <section className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
        <h2 className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]">
          Identidade e tema
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="app-name"
              className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]"
            >
              Nome do aplicativo
            </label>
            <input
              id="app-name"
              type="text"
              maxLength={32}
              value={settings.appName}
              onChange={(e) =>
                patch({ appName: e.target.value || 'Dominó Placar' })
              }
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3.5 py-2 text-sm font-medium text-[#111312] focus:border-[#15803D] focus:outline-none dark:border-[#2E3732] dark:bg-[#0E1210] dark:text-[#F4F5F4]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]">
              Tema da interface
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl bg-[#ECECE7] p-1 dark:bg-[#0E1210]">
              <button
                type="button"
                onClick={() => patch({ theme: 'light' })}
                className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#111312] shadow-sm'
                    : 'text-[#8E9B94] hover:text-white'
                }`}
              >
                <Sun className="h-4 w-4" />
                Tema claro
              </button>
              <button
                type="button"
                onClick={() => patch({ theme: 'dark' })}
                className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-[#1E2521] text-white shadow-sm'
                    : 'text-[#525855] hover:text-[#111312]'
                }`}
              >
                <Moon className="h-4 w-4" />
                Tema escuro
              </button>
            </div>
          </div>

          {/* Default Team Colors */}
          <div>
            <span className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]">
              Cor padrão · Equipe A ({TEAM_COLORS[settings.defaultTeamAColor].label})
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {TEAM_COLOR_LIST.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-label={`Cor padrão Equipe A: ${opt.label}`}
                  onClick={() => patch({ defaultTeamAColor: opt.key })}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                    settings.defaultTeamAColor === opt.key
                      ? 'border-[#111312] dark:border-white'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: opt.swatch }}
                >
                  {settings.defaultTeamAColor === opt.key && (
                    <Check className="h-4 w-4 text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]">
              Cor padrão · Equipe B ({TEAM_COLORS[settings.defaultTeamBColor].label})
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {TEAM_COLOR_LIST.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-label={`Cor padrão Equipe B: ${opt.label}`}
                  onClick={() => patch({ defaultTeamBColor: opt.key })}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                    settings.defaultTeamBColor === opt.key
                      ? 'border-[#111312] dark:border-white'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: opt.swatch }}
                >
                  {settings.defaultTeamBColor === opt.key && (
                    <Check className="h-4 w-4 text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sound & Vibration */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#ECECE7] pt-5 sm:grid-cols-2 dark:border-[#242B27]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Volume2 className="h-5 w-5 text-[#15803D] dark:text-[#4ADE80]" />
              <div>
                <p className="text-sm font-medium text-[#111312] dark:text-[#F4F5F4]">
                  Sons ao marcar
                </p>
                <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                  Sinal sonoro discreto em pontos e gatos
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => {
                const next = !settings.soundEnabled;
                patch({ soundEnabled: next });
                if (next) playFeedbackSound(true, 'point');
              }}
              className={`min-h-[34px] w-14 shrink-0 rounded-full p-1 transition-colors ${
                settings.soundEnabled
                  ? 'bg-[#15803D] dark:bg-[#16A34A]'
                  : 'bg-[#D4D4CE] dark:bg-[#2E3732]'
              }`}
            >
              <span
                className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                  settings.soundEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Vibrate className="h-5 w-5 text-[#15803D] dark:text-[#4ADE80]" />
              <div>
                <p className="text-sm font-medium text-[#111312] dark:text-[#F4F5F4]">
                  Vibração opcional
                </p>
                <p className="text-xs text-[#646B67] dark:text-[#8E9B94]">
                  Retorno tátil em celulares compatíveis
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.vibrationEnabled}
              onClick={() => {
                const next = !settings.vibrationEnabled;
                patch({ vibrationEnabled: next });
                if (next) triggerHaptic(true, 25);
              }}
              className={`min-h-[34px] w-14 shrink-0 rounded-full p-1 transition-colors ${
                settings.vibrationEnabled
                  ? 'bg-[#15803D] dark:bg-[#16A34A]'
                  : 'bg-[#D4D4CE] dark:bg-[#2E3732]'
              }`}
            >
              <span
                className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                  settings.vibrationEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Default Game & Gato Rules */}
      <section className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
        <h2 className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]">
          Regras padrão para novas partidas
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            {settings.defaultGatoRuleMode === 'points_to_gato' ? (
              <>
                <span className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]">
                  Meta padrão de gatos para vencer
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GATO_WIN_PRESETS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => patch({ defaultGatoWinThreshold: val })}
                      className={`min-h-[42px] rounded-xl px-4 text-sm font-semibold tabular-nums transition-colors ${
                        settings.defaultGatoWinThreshold === val
                          ? 'bg-[#15803D] text-white dark:bg-[#16A34A]'
                          : 'border border-[#D8D8D2] bg-[#FBFBF9] text-[#111312] dark:border-[#2E3732] dark:bg-[#0E1210] dark:text-[#F4F5F4]'
                      }`}
                    >
                      {val} gatos
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => patch({ defaultGatoWinThreshold: 0 })}
                    className={`min-h-[42px] rounded-xl px-4 text-sm font-semibold transition-colors ${
                      settings.defaultGatoWinThreshold === 0
                        ? 'bg-[#15803D] text-white dark:bg-[#16A34A]'
                        : 'border border-[#D8D8D2] bg-[#FBFBF9] text-[#111312] dark:border-[#2E3732] dark:bg-[#0E1210] dark:text-[#F4F5F4]'
                    }`}
                  >
                    Livre
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]">
                  Pontuação máxima padrão
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TARGET_SCORE_PRESETS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => patch({ defaultTargetScore: val })}
                      className={`min-h-[42px] rounded-xl px-4 text-sm font-semibold tabular-nums transition-colors ${
                        settings.defaultTargetScore === val
                          ? 'bg-[#15803D] text-white dark:bg-[#16A34A]'
                          : 'border border-[#D8D8D2] bg-[#FBFBF9] text-[#111312] dark:border-[#2E3732] dark:bg-[#0E1210] dark:text-[#F4F5F4]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="mt-4">
              <label
                htmlFor="settings-quick-points"
                className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]"
              >
                Botões rápidos de pontuação
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="settings-quick-points"
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3.5 font-mono text-sm text-[#111312] focus:border-[#15803D] focus:outline-none dark:border-[#2E3732] dark:bg-[#0E1210] dark:text-[#F4F5F4]"
                />
                <button
                  type="button"
                  onClick={handleSaveQuickPoints}
                  className="min-h-[44px] whitespace-nowrap rounded-xl bg-[#111312] px-4 text-xs font-semibold text-white dark:bg-[#F4F5F4] dark:text-[#0B0D0C]"
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label
              htmlFor="default-gato-rule"
              className="block text-xs font-medium text-[#525855] dark:text-[#A3AFA8]"
            >
              Regra padrão dos gatos
            </label>
            <select
              id="default-gato-rule"
              value={settings.defaultGatoRuleMode}
              onChange={(e) =>
                patch({ defaultGatoRuleMode: e.target.value as GatoRuleMode })
              }
              className="min-h-[46px] w-full rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3.5 text-sm text-[#111312] focus:border-[#15803D] focus:outline-none dark:border-[#2E3732] dark:bg-[#0E1210] dark:text-[#F4F5F4]"
            >
              {GATO_RULE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {settings.defaultGatoRuleMode === 'points_to_gato' && (
              <div className="max-w-[220px]">
                <label className="block text-xs text-[#646B67] dark:text-[#8E9B94]">
                  Pontos para ganhar 1 gato
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={settings.defaultPointsPerGato || 4}
                  onChange={(e) =>
                    patch({
                      defaultPointsPerGato: Math.max(
                        1,
                        Number(e.target.value) || 4
                      ),
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3 text-sm font-semibold tabular-nums dark:border-[#2E3732] dark:bg-[#0E1210]"
                />
                <p className="mt-1.5 text-xs text-[#646B67] dark:text-[#8E9B94]">
                  A primeira equipe a atingir esse valor ganha 1 gato e zera os
                  pontos de todas as equipes.
                </p>
              </div>
            )}

            {settings.defaultGatoRuleMode === 'bonus_points' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#646B67] dark:text-[#8E9B94]">
                    Pontos por gato
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={settings.defaultGatoPointsValue}
                    onChange={(e) =>
                      patch({
                        defaultGatoPointsValue: Math.max(
                          1,
                          Number(e.target.value) || 10
                        ),
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3 text-sm tabular-nums dark:border-[#2E3732] dark:bg-[#0E1210]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#646B67] dark:text-[#8E9B94]">
                    Somar para
                  </label>
                  <select
                    value={settings.defaultGatoAppliesTo}
                    onChange={(e) =>
                      patch({
                        defaultGatoAppliesTo: e.target.value as GatoAppliesTo,
                      })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3 text-sm dark:border-[#2E3732] dark:bg-[#0E1210]"
                  >
                    <option value="self">Própria equipe</option>
                    <option value="opponent">Adversária</option>
                  </select>
                </div>
              </div>
            )}

            {settings.defaultGatoRuleMode === 'auto_win' && (
              <div className="max-w-[200px]">
                <label className="block text-xs text-[#646B67] dark:text-[#8E9B94]">
                  Gatos para vencer
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={settings.defaultGatoWinThreshold}
                  onChange={(e) =>
                    patch({
                      defaultGatoWinThreshold: Math.max(
                        1,
                        Number(e.target.value) || 5
                      ),
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3 text-sm tabular-nums dark:border-[#2E3732] dark:bg-[#0E1210]"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Favorite Teams */}
      <section className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
        <h2 className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]">
          Equipes favoritas ({favorites.length})
        </h2>

        <form
          onSubmit={handleAddFavorite}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <input
            type="text"
            maxLength={40}
            value={newFavName}
            onChange={(e) => setNewFavName(e.target.value)}
            placeholder="Nome da equipe"
            className="min-h-[44px] rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3.5 text-sm sm:col-span-6 dark:border-[#2E3732] dark:bg-[#0E1210]"
          />
          <select
            value={newFavColor}
            onChange={(e) => setNewFavColor(e.target.value as TeamColorKey)}
            className="min-h-[44px] rounded-xl border border-[#D8D8D2] bg-[#FBFBF9] px-3 text-sm sm:col-span-3 dark:border-[#2E3732] dark:bg-[#0E1210]"
          >
            {TEAM_COLOR_LIST.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534] sm:col-span-3 dark:bg-[#16A34A]"
          >
            <Plus className="h-4 w-4" />
            Adicionar
          </button>
        </form>

        {favorites.length === 0 ? (
          <p className="mt-5 text-sm text-[#646B67] dark:text-[#8E9B94]">
            Nenhuma equipe favorita cadastrada ainda.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#ECECE7] dark:divide-[#1F2622]">
            {favorites.map((fav) => (
              <li
                key={fav.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: TEAM_COLORS[fav.color].swatch }}
                  />
                  <p className="truncate text-sm font-semibold text-[#111312] dark:text-[#F4F5F4]">
                    {fav.name}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Remover ${fav.name}`}
                  onClick={() => onDeleteFavorite(fav.id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#8E9691] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:bg-[#2D1616] dark:hover:text-[#F87171]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Local Storage Backup & Restore */}
      <section className="rounded-2xl border border-[#E4E4E0] bg-white p-5 sm:p-6 dark:border-[#242B27] dark:bg-[#141816]">
        <h2 className="font-display text-lg font-semibold text-[#111312] dark:text-[#F4F5F4]">
          Armazenamento local e backup
        </h2>
        <p className="mt-1 text-sm text-[#646B67] dark:text-[#94A099]">
          Seus dados ({matchesCount} partida{matchesCount === 1 ? '' : 's'} e{' '}
          {favorites.length} equipe{favorites.length === 1 ? '' : 's'} favorita
          {favorites.length === 1 ? '' : 's'}) ficam salvos no navegador e
          funcionam offline. Exporte um backup para transferir para outro
          aparelho.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#111312] px-5 text-sm font-semibold text-white hover:bg-[#27272A] dark:bg-[#F4F5F4] dark:text-[#0B0D0C] dark:hover:bg-white"
          >
            <Download className="h-4 w-4" />
            Exportar backup (.json)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#D4D4CE] bg-white px-5 text-sm font-semibold text-[#111312] hover:bg-[#F2F2EE] dark:border-[#2E3732] dark:bg-[#1A201D] dark:text-[#F4F5F4]"
          >
            <Upload className="h-4 w-4" />
            Restaurar backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            className="flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#B91C1C]/35 px-5 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] dark:border-[#EF4444]/35 dark:text-[#F87171] dark:hover:bg-[#2D1616]"
          >
            <Trash2 className="h-4 w-4" />
            Limpar todos os dados
          </button>
        </div>
      </section>

      <ConfirmModal
        open={showClearConfirm}
        title="Apagar todos os dados locais?"
        description="Todas as partidas, estatísticas, equipes favoritas e personalizações salvas neste navegador serão excluídas. Recomendamos exportar um backup antes."
        confirmLabel="Apagar tudo"
        destructive
        onConfirm={() => {
          setShowClearConfirm(false);
          onClearAllData();
        }}
        onCancel={() => setShowClearConfirm(false)}
      />
    </div>
  );
}
