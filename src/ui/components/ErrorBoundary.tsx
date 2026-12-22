import React from 'react';
import { RefreshCw } from 'lucide-react';
import { ZetaSajuLogo } from './SajuIcons';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || '예기치 못한 화면 오류가 발생했습니다.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="flex min-h-screen flex-col items-center justify-center bg-ink p-6 text-center text-fg">
          <ZetaSajuLogo className="mb-4 h-12 w-12" />
          <h2 className="text-title font-bold">제타 인연록을 불러오는 중 문제가 생겼어요</h2>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-fg-3">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            className="mt-5 flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-hover"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            다시 불러오기
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
