// @ts-nocheck
// ============================================
// GNECT Error Boundary — Catches React errors
// Logs to /api/error-log and shows fallback UI
// ============================================

import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to server
    try {
      fetch("/api/error-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: error.message,
          type: "frontend_crash",
          stack_trace: error.stack,
          screen: window.location.pathname,
          user_agent: navigator.userAgent,
        }),
      }).catch(() => {});
    } catch {}
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center min-h-[200px] p-6 text-center">
          <AlertTriangle className="w-10 h-10 text-[#ff6b6b] mb-3" />
          <h3 className="text-sm font-semibold text-[#e9edef] mb-1">Something went wrong</h3>
          <p className="text-xs text-[#8696a0] mb-3">The error has been logged. Try refreshing the page.</p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="px-4 py-2 rounded-lg bg-[#00a884] text-[#0a1014] text-xs font-semibold active:scale-95 transition-transform"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
