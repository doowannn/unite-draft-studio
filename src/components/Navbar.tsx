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
    <header className="sticky top-0 z-40 border-b border-[#232836] bg-[#0c0e12]/95 backdrop-blur-sm">
      <div className="max-w-[1520px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <UniteStudioLogo className="w-7 h-7 shrink-0" />
          <div className="leading-tight">
            <div className="font-display font-bold text-sm sm:text-base tracking-tight text-white">
              Singkong Keju
            </div>
            <div className="text-[11px] text-purple-300/90 hidden sm:block">
              LCQ Draft & Scouting Studio
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTab(t.id)}
                  className={`relative flex items-center gap-2 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1a1f2b] text-white border border-[#2d3548]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-[#141821] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">{t.label}</span>
                  <span className="md:hidden">{t.shortLabel}</span>
                  {t.badge !== undefined && (
                    <span className="px-1.5 py-0.2 text-[10px] rounded bg-[#232938] text-slate-300 font-semibold">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Cloud Sync Indicator */}
          <button
            type="button"
            onClick={onRefreshCloud}
            title="Klik untuk memuat ulang data terbaru dari Cloud"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#13161d] hover:bg-[#1a1f2b] border border-[#232836] text-[11px] font-medium cursor-pointer transition"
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
                <span className="text-emerald-300">Cloud Sync</span>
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
  );
}
