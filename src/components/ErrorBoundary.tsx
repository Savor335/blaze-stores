import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected storefront error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Blaze Store ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] text-[#111113] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-black/10 rounded-xl p-8 space-y-4">
            <p className="text-xs font-medium text-[#FF4D1C]">Storefront Recovery</p>
            <h1 className="text-2xl font-semibold tracking-tight">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#52525B] leading-relaxed">
              Your shopping bag is preserved locally. Reload the page to continue
              browsing Blaze Store.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#111113] text-white rounded-lg hover:bg-[#FF4D1C] transition-colors cursor-pointer"
            >
              Reload Blaze Store
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
