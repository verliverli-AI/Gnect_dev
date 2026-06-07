import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { LinksFunction, MetaFunction } from "react-router";
import { Toaster } from "sonner";

export const meta: MetaFunction = () => {
  return [
    { title: "GNECT" },
    { name: "description", content: "Privacy-first hookup web app — Telegram Mini App" },
    { name: "theme-color", content: "#17212b" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
  ];
};

export const links: LinksFunction = () => {
  return [
    {
      rel: "preconnect",
      href: "https://fonts.googleapis.com",
    },
    {
      rel: "preconnect",
      href: "https://fonts.gstatic.com",
      crossOrigin: "anonymous",
    },
    {
      rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap",
    },
  ];
};

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <Meta />
        <Links />
        {/* Telegram Web App SDK */}
        <script src="https://telegram.org/js/telegram-web-app.js" />
      </head>
      <body className="font-sans antialiased" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--tg-surface)",
              color: "var(--tg-text)",
              border: "1px solid var(--tg-border)",
            },
          }}
        />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--tg-bg)] p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-[var(--tg-accent)] mb-4">GNECT</h1>
        <p className="text-[var(--tg-text-secondary)] text-sm">Something went wrong. Please try again.</p>
      </div>
    </div>
  );
}
