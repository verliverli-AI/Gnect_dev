// @ts-nocheck
// ============================================
// GNECT Admin Dashboard — Stats + overview
// Telegram dark theme
// ============================================

import { useState, useEffect } from "react";
import { Users, UserPlus, MessageSquare, AlertTriangle, Bug, Lightbulb, Wifi, Globe } from "lucide-react";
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
        <div className="animate-spin h-6 w-6 border-2 border-[#00a884] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!data) return <p className="text-center py-10 text-[#8696a0]">Failed to load dashboard</p>;

  const stats = [
    { label: "Total Users", value: data.users.total, icon: Users, color: "text-[#00a884]" },
    { label: "Online Now", value: data.users.online, icon: Wifi, color: "text-[#4fc3f7]" },
    { label: "New Today", value: data.users.newToday, icon: UserPlus, color: "text-[#81c784]" },
    { label: "New This Week", value: data.users.newThisWeek, icon: UserPlus, color: "text-[#aed581]" },
    { label: "Total Chats", value: data.content.totalChats, icon: MessageSquare, color: "text-[#ffb74d]" },
    { label: "Total Messages", value: data.content.totalMessages, icon: MessageSquare, color: "text-[#ff8a65]" },
    { label: "Community Posts", value: data.content.totalCommunityPosts, icon: MessageSquare, color: "text-[#ba68c8]" },
    { label: "User Reports", value: data.reports.pendingUserReports, icon: AlertTriangle, color: "text-[#ff6b6b]" },
    { label: "Post Reports", value: data.reports.pendingPostReports, icon: AlertTriangle, color: "text-[#ef5350]" },
    { label: "Unresolved Errors", value: data.errors.unresolved, icon: Bug, color: "text-[#ff7043]" },
    { label: "New Feedback", value: data.feedback.newCount, icon: Lightbulb, color: "text-[#ffd54f]" },
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-[#1e2f3a] rounded-lg p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <stat.icon className={`w-3.5 h-3.5 ${stat.color}`} />
              <span className="text-[10px] text-[#8696a0] font-medium">{stat.label}</span>
            </div>
            <p className="text-lg font-bold text-[#e9edef]">{stat.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Country Breakdown */}
      {data.countryBreakdown.length > 0 && (
        <div className="bg-[#1e2f3a] rounded-lg p-3">
          <h3 className="text-xs font-semibold text-[#8696a0] mb-2 flex items-center gap-1">
            <Globe className="w-3.5 h-3.5" /> Countries
          </h3>
          <div className="space-y-1.5">
            {data.countryBreakdown.map((c) => (
              <div key={c.country} className="flex items-center justify-between text-sm">
                <span className="text-[#e9edef]">{c.flag} {c.country}</span>
                <span className="text-[#8696a0] font-semibold">{c.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Region Breakdown */}
      {data.regionBreakdown.length > 0 && (
        <div className="bg-[#1e2f3a] rounded-lg p-3">
          <h3 className="text-xs font-semibold text-[#8696a0] mb-2 flex items-center gap-1">
            <Globe className="w-3.5 h-3.5" /> Top Regions
          </h3>
          <div className="space-y-1.5">
            {data.regionBreakdown.map((r) => (
              <div key={r.region} className="flex items-center justify-between text-sm">
                <span className="text-[#e9edef]">{r.countryFlag} {r.region}</span>
                <span className="text-[#8696a0] font-semibold">{r.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
