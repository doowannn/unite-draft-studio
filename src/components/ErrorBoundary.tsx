import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Terjadi kesalahan tidak terduga.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleClearLocalAndReload = () => {
    try {
      localStorage.clear();
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-[#090b0f] text-[#d4dce8] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-md border border-[#c82d42]/55 bg-[#10131a] p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[#f88996]">
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h1 className="font-display font-bold text-base text-[#f8fafc]">
              Aplikasi Mengalami Gangguan Render
            </h1>
          </div>
          <p className="text-xs text-[#d4dce8] leading-relaxed">
            Data lokal atau state halaman sempat tidak sinkron. Muat ulang halaman terlebih dahulu;
            jika tetap muncul, bersihkan cache lokal (data Cloud Sync tetap aman).
          </p>
          {this.state.message && (
            <pre className="p-2.5 rounded bg-[#141821] border border-[#1f2533] text-[10px] text-[#f88996] overflow-x-auto">
              {this.state.message}
            </pre>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 flex items-center justify-center gap-1.5 h-9 px-3 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-bold text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Muat Ulang
            </button>
            <button
              type="button"
              onClick={this.handleClearLocalAndReload}
              className="h-9 px-3 rounded bg-[#141821] hover:bg-[#c82d42]/20 hover:text-[#f88996] border border-[#5c6882] text-xs font-semibold text-[#d4dce8]"
            >
              Reset Cache Lokal
            </button>
          </div>
        </div>
      </div>
    );
  }
}
