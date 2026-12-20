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
      <header className="sticky top-0 z-40 border-b border-[#232836] bg-[#0c0e12]/95 backdrop-blur-md">
        <div className="max-w-[1520px] mx-auto px-3 sm:px-4 h-12 md:h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <UniteStudioLogo className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <div className="leading-tight min-w-0">
              <div className="font-display font-bold text-sm sm:text-base tracking-tight text-white truncate">
                Singkong Keju
              </div>
              <div className="text-[10px] sm:text-[11px] text-purple-300/90 hidden sm:block">
                LCQ Draft & Scouting Studio
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Horizontal Tabs */}
            <nav className="hidden md:flex items-center gap-1">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTab(t.id)}
                    className={`relative flex items-center gap-2 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1a1f2b] text-white border border-[#2d3548]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#141821] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                    {t.badge !== undefined && (
                      <span className="px-1.5 py-0.2 text-[10px] rounded bg-[#232938] text-slate-300 font-semibold">
                        {t.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Cloud Sync Indicator (always visible on both Mobile & Desktop!) */}
            <button
              type="button"
              onClick={onRefreshCloud}
              title="Klik untuk memuat ulang data terbaru dari Cloud"
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md bg-[#13161d] hover:bg-[#1a1f2b] active:scale-[0.98] border border-[#232836] text-[11px] font-medium cursor-pointer transition"
            >
              {syncStatus === 'saving' || syncStatus === 'loading' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  <span className="text-amber-300">
                    {syncStatus === 'loading' ? 'Memuat...' : 'Menyimpan...'}
                  </span>
                </>
              ) : syncStatus === 'synced' ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Synced</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-400">Lokal</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#232836] bg-[#0c0e12]/96 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-purple-300' : 'text-slate-500 active:text-slate-200'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-b bg-purple-500" />
                )}
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {t.badge !== undefined && t.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] px-1 flex items-center justify-center rounded-full bg-purple-600 text-[8px] font-bold text-white">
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
