import React from 'react';

export function withAssetErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  moduleName?: string
) {
  class AssetErrorBoundary extends React.Component<{ children?: React.ReactNode }, { hasError: boolean }> {
    state = { hasError: false };

    static getDerivedStateFromError() {
      return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      const name = moduleName || Component.displayName || Component.name || 'UnknownModule';
      console.error(`[ASSET:${name}]`, error, errorInfo);
    }

    render() {
      if (this.state.hasError) return null;
      return this.props.children;
    }
  }

  const Wrapped: React.FC<P> = (props) => {
    return (
      <AssetErrorBoundary>
        {React.createElement(Component, props)}
      </AssetErrorBoundary>
    );
  };

  Wrapped.displayName = `withAssetErrorBoundary(${moduleName || Component.displayName || Component.name || 'Component'})`;

  return Wrapped;
}
