import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ClipboardCopy,
  FolderOpen,
  Laptop,
  LayoutGrid,
  MessageSquare,
  Moon,
  MoreHorizontal,
  MousePointerClick,
  Music2,
  Send,
  Settings,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import type { Device, Language, NavSection, ThemeMode } from '../types';
import type { Translations } from '../i18n';
import { DeviceIcon } from './DeviceIcon';
import { M3_EASE, M3_SPRING } from './M3Controls';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  devices: Device[];
  activeDeviceId: string;
  onSelectDevice: (id: string) => void;
  unreadNotifications: number;
  unreadMessages: number;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  isDarkResolved: boolean;
  language: Language;
  onToggleLanguage: () => void;
  t: Translations;
}

const NAV_ITEMS: { id: NavSection; icon: typeof LayoutGrid }[] = [
  { id: 'overview', icon: LayoutGrid },
  { id: 'clipboard', icon: ClipboardCopy },
  { id: 'share', icon: Send },
  { id: 'remote', icon: MousePointerClick },
  { id: 'media', icon: Music2 },
  { id: 'notifications', icon: Bell },
  { id: 'messages', icon: MessageSquare },
  { id: 'commands', icon: Terminal },
  { id: 'storage', icon: FolderOpen },
  { id: 'connect', icon: Laptop },
  { id: 'settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavSection[] = ['overview', 'clipboard', 'share', 'remote'];

export function Sidebar({
  activeSection,
  onSelectSection,
  devices,
  activeDeviceId,
  onSelectDevice,
  unreadNotifications,
  unreadMessages,
  themeMode,
  onCycleTheme,
  isDarkResolved,
  language,
  onToggleLanguage,
  t,
}: SidebarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const pairedDevices = devices.filter((d) => d.paired);

  const getCount = (id: NavSection): number => {
    if (id === 'notifications') return unreadNotifications;
    if (id === 'messages') return unreadMessages;
    return 0;
  };

  const handleMobileNav = (section: NavSection) => {
    onSelectSection(section);
    setMoreOpen(false);
  };

  return (
    <>
      {/* Desktop Material 3 Navigation Drawer */}
      <aside className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:border-r lg:border-m3-outline-variant/60 lg:bg-m3-surface-low lg:px-3.5 lg:py-5 lg:h-screen lg:sticky lg:top-0">
        {/* Brand */}
        <div className="mb-5 flex items-center gap-3 px-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-m3-primary text-m3-on-primary shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="10" height="12" rx="2" />
              <rect x="13" y="8" width="7" height="12" rx="1.6" fill="currentColor" fillOpacity="0.18" />
            </svg>
          </div>
          <span className="text-[17px] font-semibold tracking-tight text-m3-on-surface whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        {/* Paired Device Switcher */}
        <div className="mb-4 px-1">
          <p className="mb-1.5 px-2.5 text-[11px] font-medium text-m3-on-surface-variant">
            {t.common.paired}
          </p>
          <div className="flex flex-col gap-0.5">
            {pairedDevices.map((device) => {
              const selected = device.id === activeDeviceId;
              return (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => onSelectDevice(device.id)}
                  className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-m3-surface text-m3-on-surface shadow-sm'
                      : 'text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      selected
                        ? 'bg-m3-primary-container text-m3-on-primary-container'
                        : 'bg-m3-surface-container text-m3-on-surface-variant'
                    }`}
                  >
                    <DeviceIcon type={device.type} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium leading-tight">
                      {device.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-m3-on-surface-variant tabular">
                      {device.reachable ? `${device.battery}% · ${t.common.connected}` : t.common.offline}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-2 mb-3 h-px bg-m3-outline-variant/60" />

        {/* Navigation Links */}
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-1">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeSection === id;
            const count = getCount(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSection(id)}
                className={`relative flex items-center justify-between gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'text-m3-on-primary-container'
                    : 'text-m3-on-surface-variant hover:bg-m3-surface-container/70 hover:text-m3-on-surface'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktopNavPill"
                    transition={M3_SPRING}
                    className="absolute inset-0 rounded-full bg-m3-primary-container"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{t.nav[id]}</span>
                </span>
                {count > 0 && (
                  <span className="relative z-10 text-[11px] font-semibold tabular text-m3-primary">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom quick theme & language controls */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-m3-outline-variant/60 px-1 pt-3">
          <button
            type="button"
            onClick={onCycleTheme}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-m3-surface-container px-3 py-2 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer whitespace-nowrap"
            title={`${t.settings.themeMode}: ${themeMode}`}
          >
            {isDarkResolved ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>
              {themeMode === 'system'
                ? t.common.system
                : themeMode === 'dark'
                  ? t.common.dark
                  : t.common.light}
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="flex items-center justify-center rounded-full bg-m3-surface-container px-3.5 py-2 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer whitespace-nowrap"
          >
            {language === 'en' ? 'বাংলা' : 'EN'}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-m3-outline-variant/60 bg-m3-surface/92 px-1 backdrop-blur-md lg:hidden"
      >
        {MOBILE_PRIMARY_TABS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleMobileNav(id)}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <span
                className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'text-m3-on-primary-container' : 'text-m3-on-surface-variant'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobileNavPill"
                    transition={M3_SPRING}
                    className="absolute inset-0 rounded-full bg-m3-primary-container"
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px]" />
              </span>
              <span
                className={`max-w-[68px] truncate text-[10.5px] font-medium ${
                  active ? 'text-m3-on-surface' : 'text-m3-on-surface-variant'
                }`}
              >
                {t.nav[id]}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex min-h-[44px] flex-col items-center justify-center gap-1 cursor-pointer"
        >
          <span
            className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
              !MOBILE_PRIMARY_TABS.includes(activeSection)
                ? 'bg-m3-primary-container text-m3-on-primary-container'
                : 'text-m3-on-surface-variant'
            }`}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" />
          </span>
          <span className="text-[10.5px] font-medium text-m3-on-surface-variant">
            {t.common.more}
          </span>
        </button>
      </nav>

      {/* Mobile More Drawer Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <div className="fixed inset-0 z-50 flex items-end lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMoreOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: M3_EASE }}
              className="relative z-10 w-full rounded-t-[28px] bg-m3-surface px-5 pb-7 pt-3 shadow-2xl"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-m3-outline-variant" />
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-m3-on-surface">{t.common.more}</h2>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label={t.common.close}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Quick Device Picker on Mobile */}
              <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
                {pairedDevices.map((device) => {
                  const selected = device.id === activeDeviceId;
                  return (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => onSelectDevice(device.id)}
                      className={`flex shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-m3-primary-container text-m3-on-primary-container'
                          : 'bg-m3-surface-container text-m3-on-surface'
                      }`}
                    >
                      <DeviceIcon type={device.type} className="h-4 w-4" />
                      <span className="whitespace-nowrap">{device.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {NAV_ITEMS.filter((n) => !MOBILE_PRIMARY_TABS.includes(n.id)).map(
                  ({ id, icon: Icon }) => {
                    const active = activeSection === id;
                    const count = getCount(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleMobileNav(id)}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-m3-primary-container text-m3-on-primary-container'
                            : 'bg-m3-surface-container text-m3-on-surface'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{t.nav[id]}</span>
                        </span>
                        {count > 0 && (
                          <span className="text-xs font-semibold tabular text-m3-primary">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="mt-4 flex gap-2 border-t border-m3-outline-variant/60 pt-4">
                <button
                  type="button"
                  onClick={onCycleTheme}
                  className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-full bg-m3-surface-container text-sm font-medium text-m3-on-surface cursor-pointer"
                >
                  {isDarkResolved ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  <span>
                    {themeMode === 'system'
                      ? t.common.system
                      : themeMode === 'dark'
                        ? t.common.dark
                        : t.common.light}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onToggleLanguage}
                  className="flex min-h-[44px] items-center justify-center rounded-full bg-m3-surface-container px-5 text-sm font-medium text-m3-on-surface cursor-pointer"
                >
                  {language === 'en' ? 'বাংলা' : 'English'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
