import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { AccentSeed, Language, PluginConfig, ThemeMode } from '../../types';
import type { Translations } from '../../i18n';
import { M3SegmentedControl, M3Switch } from '../M3Controls';
import { PWAInstallButton } from '../PWAInstallButton';

interface SettingsViewProps {
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  accentSeed: AccentSeed;
  onChangeAccentSeed: (seed: AccentSeed) => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  localDeviceName: string;
  onChangeLocalDeviceName: (name: string) => void;
  discoverable: boolean;
  onToggleDiscoverable: (val: boolean) => void;
  compactMode: boolean;
  onToggleCompactMode: (val: boolean) => void;
  plugins: PluginConfig[];
  onTogglePlugin: (id: string, enabled: boolean) => void;
  t: Translations;
}

const ACCENT_OPTIONS: { id: AccentSeed; label: string; swatch: string }[] = [
  { id: 'breeze', label: 'Breeze Blue', swatch: '#1a6bc7' },
  { id: 'teal', label: 'Ocean Teal', swatch: '#006a6a' },
  { id: 'sage', label: 'Forest Sage', swatch: '#2d6a42' },
  { id: 'amber', label: 'Sunset Amber', swatch: '#965200' },
  { id: 'plum', label: 'Orchid Plum', swatch: '#5e4ca2' },
];

export function SettingsView({
  themeMode,
  onChangeThemeMode,
  accentSeed,
  onChangeAccentSeed,
  language,
  onChangeLanguage,
  localDeviceName,
  onChangeLocalDeviceName,
  discoverable,
  onToggleDiscoverable,
  compactMode,
  onToggleCompactMode,
  plugins,
  onTogglePlugin,
  t,
}: SettingsViewProps) {
  const [pluginSearch, setPluginSearch] = useState('');
  const [pluginCategory, setPluginCategory] = useState<'All' | PluginConfig['category']>('All');

  const filteredPlugins = useMemo(() => {
    const q = pluginSearch.trim().toLowerCase();
    return plugins.filter((p) => {
      if (pluginCategory !== 'All' && p.category !== pluginCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q)
      );
    });
  }, [plugins, pluginSearch, pluginCategory]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      {/* Appearance & Material 3 Palette */}
      <section className="flex flex-col gap-6 rounded-[28px] bg-m3-surface p-6">
        <h2 className="text-base font-semibold text-m3-on-surface">{t.settings.appearance}</h2>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-medium text-m3-on-surface">{t.settings.themeMode}</span>
          <M3SegmentedControl<ThemeMode>
            layoutId="settingsTheme"
            value={themeMode}
            onChange={onChangeThemeMode}
            options={[
              { value: 'light', label: t.common.light },
              { value: 'dark', label: t.common.dark },
              { value: 'system', label: t.common.system },
            ]}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-m3-outline-variant/60 pt-5">
          <span className="text-sm font-medium text-m3-on-surface">{t.settings.accentColor}</span>
          <div className="flex flex-wrap gap-2.5">
            {ACCENT_OPTIONS.map((opt) => {
              const selected = accentSeed === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeAccentSeed(opt.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-m3-primary-container text-m3-on-primary-container'
                      : 'bg-m3-surface-low text-m3-on-surface hover:bg-m3-surface-container'
                  }`}
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: opt.swatch }}
                  >
                    {selected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-m3-outline-variant/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-medium text-m3-on-surface">{t.settings.language}</span>
          <M3SegmentedControl<Language>
            layoutId="settingsLang"
            value={language}
            onChange={onChangeLanguage}
            options={[
              { value: 'en', label: 'English' },
              { value: 'bn', label: 'বাংলা' },
            ]}
          />
        </div>

        <div className="flex items-start justify-between gap-4 border-t border-m3-outline-variant/60 pt-5">
          <div>
            <p className="text-sm font-medium text-m3-on-surface">{t.settings.compactMode}</p>
            <p className="mt-0.5 text-xs text-m3-on-surface-variant">
              {t.settings.compactModeDesc}
            </p>
          </div>
          <M3Switch
            checked={compactMode}
            onChange={onToggleCompactMode}
            label={t.settings.compactMode}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-m3-outline-variant/60 pt-5">
          <div>
            <p className="text-sm font-medium text-m3-on-surface">
              {language === 'bn' ? 'ফোনে অ্যাপ ইনস্টল' : 'Phone installation'}
            </p>
            <p className="mt-0.5 text-xs text-m3-on-surface-variant">
              {language === 'bn'
                ? 'হোম স্ক্রিনে ইনস্টল করে নেটিভ অ্যাপের মতো ব্যবহার করুন।'
                : 'Install this web app on Android or iPhone home screen.'}
            </p>
          </div>
          <PWAInstallButton language={language} variant="tonal" showFallbackHint />
        </div>
      </section>

      {/* Local Device Identity */}
      <section className="flex flex-col gap-5 rounded-[28px] bg-m3-surface p-6">
        <h2 className="text-base font-semibold text-m3-on-surface">{t.settings.deviceIdentity}</h2>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium text-m3-on-surface">{t.settings.deviceName}</span>
          <input
            type="text"
            value={localDeviceName}
            onChange={(e) => onChangeLocalDeviceName(e.target.value)}
            className="max-w-md rounded-2xl bg-m3-surface-low px-4 py-2.5 text-sm text-m3-on-surface focus:bg-m3-surface-container focus:outline-none"
          />
        </label>

        <div className="flex items-start justify-between gap-4 border-t border-m3-outline-variant/60 pt-5">
          <div>
            <p className="text-sm font-medium text-m3-on-surface">{t.settings.discoverable}</p>
            <p className="mt-0.5 text-xs text-m3-on-surface-variant">
              {t.settings.discoverableDesc}
            </p>
          </div>
          <M3Switch
            checked={discoverable}
            onChange={onToggleDiscoverable}
            label={t.settings.discoverable}
          />
        </div>
      </section>

      {/* Plugins Manager */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-m3-on-surface">
              {t.settings.pluginsTitle}
            </h2>
            <p className="mt-0.5 text-sm text-m3-on-surface-variant">
              {t.settings.pluginsSubtitle}
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-on-surface-variant" />
            <input
              type="text"
              value={pluginSearch}
              onChange={(e) => setPluginSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full rounded-full bg-m3-surface-low py-2 pl-9 pr-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4">
          <M3SegmentedControl<'All' | PluginConfig['category']>
            layoutId="pluginCategory"
            value={pluginCategory}
            onChange={setPluginCategory}
            options={[
              { value: 'All', label: language === 'bn' ? 'সব' : 'All' },
              { value: 'Sync', label: 'Sync' },
              { value: 'Control', label: 'Control' },
              { value: 'Media', label: 'Media' },
              { value: 'System', label: 'System' },
            ]}
          />
        </div>

        <div className="mt-4 flex flex-col divide-y divide-m3-outline-variant/60">
          {filteredPlugins.map((plugin) => (
            <div
              key={plugin.id}
              className="flex items-center justify-between gap-4 py-4 first:pt-2 last:pb-1"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-m3-on-surface">
                  {language === 'bn' ? plugin.nameBn : plugin.name}
                  <span className="ml-2 text-xs font-normal text-m3-on-surface-variant">
                    · {plugin.category}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-m3-on-surface-variant">
                  {language === 'bn' ? plugin.descriptionBn : plugin.description}
                </p>
              </div>
              <M3Switch
                checked={plugin.enabled}
                onChange={(val) => onTogglePlugin(plugin.id, val)}
                label={plugin.name}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
