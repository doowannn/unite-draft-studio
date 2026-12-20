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
      <div className="min-h-screen bg-[#0c0e12] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-xl border border-red-500/40 bg-[#13161d] p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-red-400">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h1 className="font-display font-bold text-base text-white">
              Aplikasi Mengalami Gangguan Render
            </h1>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Data lokal atau state halaman sempat tidak sinkron. Muat ulang halaman terlebih dahulu;
            jika tetap muncul, bersihkan cache lokal (data Cloud Sync tetap aman).
          </p>
          {this.state.message && (
            <pre className="p-2.5 rounded-lg bg-[#0c0e12] border border-[#232836] text-[10px] text-red-300 overflow-x-auto">
              {this.state.message}
            </pre>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Muat Ulang
            </button>
            <button
              type="button"
              onClick={this.handleClearLocalAndReload}
              className="h-9 px-3 rounded-lg bg-[#1a1f2b] hover:bg-red-950/60 border border-[#2d3548] text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Reset Cache Lokal
            </button>
          </div>
        </div>
      </div>
    );
  }
}
