// @ts-nocheck
// ============================================
// GNECT Admin Panel — Full admin control panel
// Tabs: Dashboard, Users, Reports, Community, Broadcasts, Feedback, Errors, Support, Log
// Telegram dark theme
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard, Users, AlertTriangle, MessageSquare, Megaphone,
  Lightbulb, Bug, LifeBuoy, ScrollText, ChevronLeft,
} from "lucide-react";
import { AdminDashboard } from "./admin/admin-dashboard";
import { AdminUsers } from "./admin/admin-users";
import { AdminReports } from "./admin/admin-reports";
import { AdminCommunity } from "./admin/admin-community";
import { AdminBroadcasts } from "./admin/admin-broadcasts";
import { AdminFeedback } from "./admin/admin-feedback";
import { AdminErrors } from "./admin/admin-errors";
import { AdminSupport } from "./admin/admin-support";
import { AdminActionLog } from "./admin/admin-action-log";

type AdminTab = "dashboard" | "users" | "reports" | "community" | "broadcasts" | "feedback" | "errors" | "support" | "log";

const tabs: { key: AdminTab; label: string; icon: any }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "users", label: "Users", icon: Users },
  { key: "reports", label: "Reports", icon: AlertTriangle },
  { key: "community", label: "Community", icon: MessageSquare },
  { key: "broadcasts", label: "Broadcasts", icon: Megaphone },
  { key: "feedback", label: "Feedback", icon: Lightbulb },
  { key: "errors", label: "Errors", icon: Bug },
  { key: "support", label: "Support", icon: LifeBuoy },
  { key: "log", label: "Audit Log", icon: ScrollText },
];

export function AdminPanel({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 25, stiffness: 300 }}
      className="fixed inset-0 z-50 bg-[#0d161b] flex flex-col"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center gap-2 px-3 py-2.5 border-b border-[#1e2f3a] bg-[#0d161b]">
        <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#1e2f3a] transition-colors">
          <ChevronLeft className="w-5 h-5 text-[#00a884]" />
        </button>
        <h2 className="text-base font-bold text-[#e9edef]">Admin Panel</h2>
        <span className="ml-auto text-[10px] font-semibold tracking-wider text-[#00a884]/60 uppercase">Boss Mode</span>
      </div>

      {/* Tab bar */}
      <div className="shrink-0 flex overflow-x-auto border-b border-[#1e2f3a] bg-[#0d161b] no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors border-b-2 ${
              activeTab === tab.key
                ? "text-[#00a884] border-[#00a884]"
                : "text-[#8696a0] border-transparent hover:text-[#e9edef]"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {activeTab === "dashboard" && <AdminDashboard />}
        {activeTab === "users" && <AdminUsers />}
        {activeTab === "reports" && <AdminReports />}
        {activeTab === "community" && <AdminCommunity />}
        {activeTab === "broadcasts" && <AdminBroadcasts />}
        {activeTab === "feedback" && <AdminFeedback />}
        {activeTab === "errors" && <AdminErrors />}
        {activeTab === "support" && <AdminSupport />}
        {activeTab === "log" && <AdminActionLog />}
      </div>
    </motion.div>
  );
}
