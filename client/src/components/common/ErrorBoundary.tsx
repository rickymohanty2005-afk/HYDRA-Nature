import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center text-[#13382B]">
          <h1 className="text-3xl font-serif font-bold mb-3">Something went wrong</h1>
          <p className="text-sm text-[#687770] mb-6 max-w-md">
            An unexpected error occurred while loading this page. Please refresh or return home.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#13382B] text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Reload Page
            </button>
            <a
              href="/"
              className="px-5 py-2.5 rounded-full border border-[#13382B]/30 text-[#13382B] text-sm font-medium hover:bg-[#13382B]/5 transition-colors"
            >
              Go Home
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
