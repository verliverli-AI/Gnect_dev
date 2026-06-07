// @ts-nocheck
// ============================================
// GNECT Admin Dashboard — Stats + overview
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, UserPlus, MessageSquare, AlertTriangle, Bug, Lightbulb, Wifi, Globe, TrendingUp } from "lucide-react";
import { authFetch } from "~/lib/store";

interface DashboardData {
  users: { total: number; online: number; newToday: number; newThisWeek: number };
  content: { totalChats: number; totalMessages: number; totalCommunityPosts: number };
  reports: { pendingUserReports: number; pendingPostReports: number };
  errors: { unresolved: number };
  feedback: { newCount: number };
  regionBreakdown: { region: string; count: number; country: string; countryFlag: string }[];
  countryBreakdown: { country: string; flag: string; count: number }[];
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", damping: 20, stiffness: 300 } },
};

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then((d) => { if (d.ok) setData(d.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin h-6 w-6 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
      </div>
    );
  }

  if (!data) return <p className="text-center py-10 text-sm" style={{ color: "var(--tg-text-secondary)" }}>Failed to load dashboard</p>;

  const stats = [
    { label: "Total Users", value: data.users.total, icon: Users, accent: true },
    { label: "Online Now", value: data.users.online, icon: Wifi, accent: false },
    { label: "New Today", value: data.users.newToday, icon: UserPlus, accent: false },
    { label: "New This Week", value: data.users.newThisWeek, icon: TrendingUp, accent: false },
    { label: "Total Chats", value: data.content.totalChats, icon: MessageSquare, accent: false },
    { label: "Total Messages", value: data.content.totalMessages, icon: MessageSquare, accent: false },
    { label: "Community Posts", value: data.content.totalCommunityPosts, icon: MessageSquare, accent: false },
    { label: "User Reports", value: data.reports.pendingUserReports, icon: AlertTriangle, accent: false, danger: true },
    { label: "Post Reports", value: data.reports.pendingPostReports, icon: AlertTriangle, accent: false, danger: true },
    { label: "Unresolved Errors", value: data.errors.unresolved, icon: Bug, accent: false, danger: true },
    { label: "New Feedback", value: data.feedback.newCount, icon: Lightbulb, accent: false },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="p-4 space-y-4"
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map((stat) => (
          <motion.div
            key={stat.label}
            variants={itemVariants}
            className="surface-card p-4 relative overflow-hidden"
          >
            {/* Subtle glow effect for accent cards */}
            {stat.accent && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: "var(--tg-accent-glow)" }}
              />
            )}
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{
                    background: stat.danger ? "var(--tg-danger-soft)" : "var(--tg-accent-soft)",
                  }}
                >
                  <stat.icon
                    className="w-3.5 h-3.5"
                    style={{ color: stat.danger ? "var(--tg-danger)" : "var(--tg-accent)" }}
                  />
                </div>
                <span className="text-[10px] font-semibold tracking-wide uppercase" style={{ color: "var(--tg-text-tertiary)" }}>
                  {stat.label}
                </span>
              </div>
              <p className={`text-2xl font-bold ${stat.accent ? "gradient-text" : ""}`} style={!stat.accent ? { color: "var(--tg-text)" } : undefined}>
                {stat.value.toLocaleString()}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Country Breakdown */}
      {data.countryBreakdown.length > 0 && (
        <motion.div variants={itemVariants} className="surface-card p-4">
          <h3 className="text-xs font-bold tracking-wide uppercase mb-3 flex items-center gap-2" style={{ color: "var(--tg-text-secondary)" }}>
            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "var(--tg-accent-soft)" }}>
              <Globe className="w-3.5 h-3.5" style={{ color: "var(--tg-accent)" }} />
            </div>
            Countries
          </h3>
          <div className="space-y-2">
            {data.countryBreakdown.map((c, i) => (
              <div key={c.country} className="flex items-center justify-between py-1.5" style={{ borderBottom: i < data.countryBreakdown.length - 1 ? "1px solid var(--tg-divider)" : "none" }}>
                <span className="text-sm" style={{ color: "var(--tg-text)" }}>{c.flag} {c.country}</span>
                <span className="text-sm font-bold" style={{ color: "var(--tg-accent)" }}>{c.count}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Region Breakdown */}
      {data.regionBreakdown.length > 0 && (
        <motion.div variants={itemVariants} className="surface-card p-4">
          <h3 className="text-xs font-bold tracking-wide uppercase mb-3 flex items-center gap-2" style={{ color: "var(--tg-text-secondary)" }}>
            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "var(--tg-accent-soft)" }}>
              <Globe className="w-3.5 h-3.5" style={{ color: "var(--tg-accent)" }} />
            </div>
            Top Regions
          </h3>
          <div className="space-y-2">
            {data.regionBreakdown.map((r, i) => (
              <div key={r.region} className="flex items-center justify-between py-1.5" style={{ borderBottom: i < data.regionBreakdown.length - 1 ? "1px solid var(--tg-divider)" : "none" }}>
                <span className="text-sm" style={{ color: "var(--tg-text)" }}>{r.countryFlag} {r.region}</span>
                <span className="text-sm font-bold" style={{ color: "var(--tg-accent)" }}>{r.count}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
