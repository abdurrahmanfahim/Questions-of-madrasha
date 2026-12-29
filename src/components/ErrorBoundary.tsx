import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold">কিছু একটা সমস্যা হয়েছে</p>
        <button type="button" onClick={() => window.location.reload()} className="min-h-[48px] cursor-pointer rounded-lg bg-[var(--accent)] px-6 font-semibold text-[var(--accent-contrast)]">
          আবার চেষ্টা করুন
        </button>
        <a href="/" className="text-sm underline">প্রথম পাতায় যান</a>
      </div>
    );
  }
}
