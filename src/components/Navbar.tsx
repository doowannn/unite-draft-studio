import {
  Calculator,
  ClipboardList,
  Cloud,
  CloudOff,
  Layers,
  RefreshCw,
  SlidersHorizontal,
  Swords,
  UserSearch,
} from 'lucide-react';
import type { CloudSyncStatus } from '../utils/cloudSync';
import { UniteStudioLogo } from './BrandAssets';

export type ActiveTab = 'draft' | 'rivals' | 'players' | 'tierlist' | 'heroes' | 'score';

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
    { id: 'players', label: 'Cari Pemain', shortLabel: 'Pemain', icon: UserSearch },
    { id: 'tierlist', label: 'Tier List', shortLabel: 'Tier', icon: Layers },
    { id: 'heroes', label: 'Setting Hero', shortLabel: 'Hero', icon: SlidersHorizontal },
    { id: 'score', label: 'Kalkulator Score', shortLabel: 'Score', icon: Calculator },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#1f2533] bg-[#090b0f]">
        <div className="max-w-[1520px] mx-auto px-3 sm:px-4 h-12 md:h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <UniteStudioLogo className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <div className="leading-tight min-w-0">
              <div className="font-display font-bold text-base sm:text-lg tracking-wide text-[#f8fafc] truncate">
                Singkong Keju
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#b794ff] hidden sm:block">
                LCQ Draft &amp; Scouting Studio
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-1">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onChangeTab(t.id)}
                    className={`relative flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded text-xs xl:text-[13px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#141821] text-[#f8fafc] border border-[#5c6882]'
                        : 'text-[#9aa5b8] hover:text-[#f8fafc] hover:bg-[#10131a] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.label}</span>
                    {t.badge !== undefined && (
                      <span className="px-1.5 py-0.5 text-[10px] rounded-[3px] bg-[#1b212e] text-[#d4dce8] font-semibold tabular-nums">
                        {t.badge}
                      </span>
                    )}
                    {active && (
                      <span
                        className="absolute bottom-0 inset-x-2 h-[2px] bg-[#6d3be8]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={onRefreshCloud}
              aria-label="Muat ulang sinkronisasi Cloud"
              title="Klik untuk memuat ulang data terbaru dari Cloud"
              className="flex items-center gap-1.5 min-h-[38px] min-w-[44px] justify-center px-2.5 py-1.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-[11px] font-medium transition-colors"
            >
              {syncStatus === 'saving' || syncStatus === 'loading' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-[#f5b951] animate-spin" aria-hidden="true" />
                  <span className="text-[#f5b951]">
                    {syncStatus === 'loading' ? 'Memuat...' : 'Simpan...'}
                  </span>
                </>
              ) : syncStatus === 'synced' ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-[#4ade80]" aria-hidden="true" />
                  <span className="text-[#4ade80]">Synced</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-[#9aa5b8]" aria-hidden="true" />
                  <span className="text-[#d4dce8]">Lokal</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi Utama Mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#1f2533] bg-[#090b0f] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-6 h-[58px]">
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
                    ? 'text-[#f8fafc] bg-[#10131a]'
                    : 'text-[#9aa5b8] active:text-[#f8fafc] active:bg-[#10131a]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-2.5 h-[2px] bg-[#6d3be8]" aria-hidden="true" />
                )}
                <div className="relative">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {t.badge !== undefined && t.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[15px] px-1 flex items-center justify-center rounded-[3px] bg-[#6d3be8] text-[9px] font-bold text-white tabular-nums">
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
