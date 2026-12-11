import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Erro inesperado no aplicativo.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-100 p-6">
          <div className="max-w-md w-full bg-white rounded-xl border border-stone-200 p-6 shadow-sm text-stone-900">
            <h2 className="text-xl font-bold font-display text-stone-900">Ops! Algo precisou reiniciar</h2>
            <p className="mt-2 text-sm text-stone-600 break-words">
              Ocorreu uma falha de conexão ou permissão ao carregar os dados.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 text-sm font-semibold cursor-pointer"
            >
              Recarregar Jogo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
