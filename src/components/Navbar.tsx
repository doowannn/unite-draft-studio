import { Calculator, ClipboardList, Swords } from 'lucide-react';
import { UniteStudioLogo } from './BrandAssets';

export type ActiveTab = 'draft' | 'rivals' | 'score';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  rivalCount: number;
}

export function Navbar({ activeTab, onChangeTab, rivalCount }: NavbarProps) {
  const tabs: { id: ActiveTab; label: string; shortLabel: string; icon: typeof Swords; badge?: number }[] = [
    { id: 'draft', label: 'Simulasi Draft', shortLabel: 'Draft', icon: Swords },
    { id: 'rivals', label: 'Notes Tim LCQ', shortLabel: 'Notes', icon: ClipboardList, badge: rivalCount },
    { id: 'score', label: 'Kalkulator Score', shortLabel: 'Score', icon: Calculator },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#232836] bg-[#0c0e12]/95 backdrop-blur-sm">
      <div className="max-w-[1520px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <UniteStudioLogo className="w-7 h-7 shrink-0" />
          <div className="leading-tight">
            <div className="font-display font-bold text-sm sm:text-base tracking-tight text-white">
              Unite Draft Studio
            </div>
            <div className="text-[11px] text-slate-400 hidden sm:block">
              LCQ Tournament Desk
            </div>
          </div>
        </div>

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
      </div>
    </header>
  );
}
