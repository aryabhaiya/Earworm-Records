import { Component, ErrorInfo, ReactNode } from 'react';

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
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading Earworm Records.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#18110c] text-[#f3ead8] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#241a13] border border-[#3f2e22] p-8">
            <p className="font-mono text-xs text-[#e86228] tracking-wider uppercase mb-2">
              Turntable Hiccup
            </p>
            <h1 className="font-display text-2xl font-bold mb-3">
              The needle skipped.
            </h1>
            <p className="text-sm text-[#cbbda4] mb-6 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#e86228] text-[#fff8ef] font-medium text-sm hover:bg-[#f0713b] transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
