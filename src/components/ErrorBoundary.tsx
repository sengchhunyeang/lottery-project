import React from 'react';
import { ErrorPage } from '../pages/system/ErrorPage';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'មានបញ្ហាបច្ចេកទេសដែលមិនបានរំពឹងទុក។',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage
          message={this.state.errorMessage}
          onRetry={() => {
            this.setState({ hasError: false, errorMessage: '' });
            window.location.href = '/';
          }}
        />
      );
    }
    return this.props.children;
  }
}
