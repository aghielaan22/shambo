import React from 'react';
import { STORAGE_KEY } from '../lib/storage';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected runtime error.' };
  }

  override componentDidCatch(_error: Error, _info: React.ErrorInfo) {
    // Kept silent in UI; recovery options are presented below.
  }

  private handleExportRaw = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? '{}';
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shambo-recovery-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore export error
    }
  };

  private handleReset = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    window.location.reload();
  };

  override render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        className="flex min-h-screen items-center justify-center p-6 font-mono"
        style={{ backgroundColor: '#1A1B26', color: '#C0CAF5' }}
      >
        <div
          className="flex w-full max-w-md flex-col gap-4 border p-6"
          style={{ borderColor: '#3B4261', backgroundColor: '#24283B' }}
        >
          <div className="text-xs uppercase tracking-[0.18em]" style={{ color: '#F7768E' }}>
            Recovery Mode
          </div>
          <h1 className="text-lg font-bold">SHAMBO encountered a render error</h1>
          <p className="text-xs leading-relaxed" style={{ color: '#8993B8' }}>
            {this.state.message}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cursor-pointer px-4 py-2 text-xs font-semibold"
              style={{ backgroundColor: '#7AA2F7', color: '#1A1B26' }}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={this.handleExportRaw}
              className="cursor-pointer border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: '#3B4261', color: '#C0CAF5' }}
            >
              Export data
            </button>
            <button
              type="button"
              onClick={this.handleReset}
              className="cursor-pointer border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: '#F7768E', color: '#F7768E' }}
            >
              Reset state
            </button>
          </div>
        </div>
      </div>
    );
  }
}
