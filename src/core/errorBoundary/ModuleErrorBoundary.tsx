import React from 'react';

interface Props {
  children?: React.ReactNode;
  moduleName: string;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  retryCounter: number;
}

export class ModuleErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, retryCounter: 0 };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleRetry = () => {
    this.setState((prev) => ({ hasError: false, retryCounter: prev.retryCounter + 1 }));
  };

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`[MODULE:${this.props.moduleName}]`, error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div style={{
          position: 'absolute',
          top: 20,
          left: 20,
          background: 'rgba(200,0,0,0.8)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: 8,
          fontFamily: 'sans-serif',
          zIndex: 9999
        }}>
          ⚠️ Модуль «{this.props.moduleName}» временно недоступен
          <div style={{ marginTop: 10 }}>
            <button onClick={this.handleRetry} style={{ cursor: 'pointer' }}>
              Повторить
            </button>
          </div>
        </div>
      );
    }
    return <React.Fragment key={this.state.retryCounter}>{this.props.children}</React.Fragment>;
  }
}