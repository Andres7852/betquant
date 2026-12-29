import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Error inesperado en la aplicación.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('BetQuant ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: '#0c111b',
            color: '#f1f5f9',
            padding: 24,
          }}
        >
          <div
            style={{
              maxWidth: 440,
              width: '100%',
              background: '#111827',
              border: '1px solid #334155',
              borderRadius: 8,
              padding: 20,
            }}
          >
            <h1 style={{ fontSize: 18, marginBottom: 8 }}>Ocurrió un error al mostrar BetQuant</h1>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>
              {this.state.message}
            </p>
            <button
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
