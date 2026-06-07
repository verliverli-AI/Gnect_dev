// @ts-nocheck
// ============================================
// GNECT Error Boundary — Catches React errors
// Logs to /api/error-log and shows fallback UI
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { Component, type ReactNode } from "react";
import { AlertTriangle, RefreshCw, Shield } from "lucide-react";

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
        <div
          className="flex flex-col items-center justify-center min-h-[280px] p-8 text-center"
          style={{ background: "var(--tg-bg)" }}
        >
          {/* Icon */}
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
            style={{
              background: "var(--tg-danger-soft)",
              boxShadow: "0 0 30px rgba(255,71,87,0.1)",
            }}
          >
            <AlertTriangle className="w-8 h-8" style={{ color: "var(--tg-danger)" }} />
          </div>

          {/* GNECT logo */}
          <h2 className="text-2xl font-black gradient-text mb-1 tracking-tight">
            GNECT
          </h2>

          {/* Error message */}
          <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--tg-text)" }}>
            Something went wrong
          </h3>
          <p className="text-xs mb-5 max-w-[240px] leading-relaxed" style={{ color: "var(--tg-text-secondary)" }}>
            The error has been logged. Try refreshing the page.
          </p>

          {/* Retry button */}
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="btn-primary"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>

          {/* Privacy note */}
          <div className="flex items-center gap-1.5 mt-5">
            <Shield className="w-3 h-3" style={{ color: "var(--tg-text-tertiary)" }} />
            <p className="text-[10px]" style={{ color: "var(--tg-text-tertiary)" }}>
              Error reported anonymously
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
