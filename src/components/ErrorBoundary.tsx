import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="p-6 bg-red-600 text-white flex items-center gap-3">
              <AlertCircle size={24} />
              <h2 className="text-lg font-black uppercase italic tracking-tight">Ops! Algo deu errado</h2>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Ocorreu um erro inesperado na aplicação. Tente recarregar a página ou voltar para o início.
              </p>
              {this.state.error && (
                <div className="p-3 bg-slate-100 rounded-lg border border-slate-200">
                  <p className="text-[10px] font-mono text-slate-500 break-all">
                    {this.state.error.toString()}
                  </p>
                </div>
              )}
              <button 
                onClick={() => window.location.reload()}
                className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all"
              >
                <RefreshCw size={18} /> Recarregar Aplicação
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
