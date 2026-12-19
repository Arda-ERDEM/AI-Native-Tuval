import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Beklenmeyen bileşen hatası.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="widget-error-fallback" role="alert">
          <AlertTriangle size={20} />
          <div>
            <strong>{this.props.fallbackTitle || 'Bileşen Güvenli Modda Durduruldu'}</strong>
            <p>{this.state.message}</p>
          </div>
          {this.props.onReset && (
            <button
              type="button"
              className="btn-ghost-sm"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onReset?.();
              }}
            >
              Sıfırla
            </button>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
