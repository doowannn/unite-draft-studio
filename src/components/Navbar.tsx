import {
  Calculator,
  ClipboardList,
  Cloud,
  CloudOff,
  Layers,
  RefreshCw,
  SlidersHorizontal,
  Swords,
} from 'lucide-react';
import type { CloudSyncStatus } from '../utils/cloudSync';
import { UniteStudioLogo } from './BrandAssets';

export type ActiveTab = 'draft' | 'rivals' | 'tierlist' | 'heroes' | 'score';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  rivalCount: number;
  syncStatus: CloudSyncStatus;
  onRefreshCloud: () => void;
}

export function Navbar({
  activeTab,
  onChangeTab,
  rivalCount,
  syncStatus,
  onRefreshCloud,
}: NavbarProps) {
  const tabs: { id: ActiveTab; label: string; shortLabel: string; icon: typeof Swords; badge?: number }[] = [
    { id: 'draft', label: 'Simulasi Draft', shortLabel: 'Draft', icon: Swords },
    { id: 'rivals', label: 'Notes Tim LCQ', shortLabel: 'Notes', icon: ClipboardList, badge: rivalCount },
    { id: 'tierlist', label: 'Tier List', shortLabel: 'Tier', icon: Layers },
    { id: 'heroes', label: 'Setting Hero', shortLabel: 'Hero', icon: SlidersHorizontal },
    { id: 'score', label: 'Kalkulator Score', shortLabel: 'Score', icon: Calculator },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#252b3b] bg-[#0c0e12]">
        <div className="max-w-[1520px] mx-auto px-3 sm:px-4 h-12 md:h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <UniteStudioLogo className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <div className="leading-tight min-w-0">
              <div className="font-display font-bold text-base sm:text-lg tracking-wide text-white truncate">
                Singkong Keju
              </div>
              <div className="text-[10px] sm:text-[11px] text-purple-300 hidden sm:block">
                LCQ Draft &amp; Scouting Studio
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Horizontal Tabs */}
            <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-1">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onChangeTab(t.id)}
                    className={`relative flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#1a1f2b] text-white border border-[#455068]'
                        : 'text-slate-300 hover:text-white hover:bg-[#141821] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.label}</span>
                    {t.badge !== undefined && (
                      <span className="px-1.5 py-0.5 text-[10px] rounded bg-[#232938] text-slate-200 font-semibold tabular-nums">
                        {t.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Cloud Sync Indicator (always visible on both Mobile & Desktop) */}
            <button
              type="button"
              onClick={onRefreshCloud}
              aria-label="Muat ulang sinkronisasi Cloud"
              title="Klik untuk memuat ulang data terbaru dari Cloud"
              className="flex items-center gap-1.5 min-h-[38px] min-w-[44px] justify-center px-2.5 py-1.5 rounded-lg bg-[#13161d] hover:bg-[#1a1f2b] active:scale-[0.98] border border-[#3a4459] text-[11px] font-medium transition"
            >
              {syncStatus === 'saving' || syncStatus === 'loading' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" aria-hidden="true" />
                  <span className="text-amber-300">
                    {syncStatus === 'loading' ? 'Memuat...' : 'Simpan...'}
                  </span>
                </>
              ) : syncStatus === 'synced' ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Synced</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span className="text-slate-300">Lokal</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#252b3b] bg-[#0c0e12] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-[58px]">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onChangeTab(t.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'text-white bg-[#151a24]'
                    : 'text-slate-400 active:text-white active:bg-[#13161d]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-2.5 h-[3px] rounded-b bg-purple-400" aria-hidden="true" />
                )}
                <div className="relative">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {t.badge !== undefined && t.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[15px] px-1 flex items-center justify-center rounded-full bg-purple-600 text-[9px] font-bold text-white tabular-nums">
                      {t.badge}
                    </span>
                  )}
                </div>
                <span className="leading-none">{t.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
