// @ts-nocheck
// ============================================
// GNECT Admin Panel — Full admin control panel
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// Tabs: Dashboard, Users, Reports, Community, Broadcasts, Feedback, Errors, Support, Log
// ============================================

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Users, AlertTriangle, MessageSquare, Megaphone,
  Lightbulb, Bug, LifeBuoy, ScrollText, ChevronLeft, Shield,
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
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 320 }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "var(--tg-bg)" }}
    >
      {/* Glass Header */}
      <div className="glass shrink-0 flex items-center gap-3 px-4 py-3" style={{ borderBottom: "1px solid var(--tg-border)" }}>
        <motion.button
          onClick={onClose}
          whileTap={{ scale: 0.9 }}
          className="p-2 rounded-xl transition-colors"
          style={{ background: "var(--tg-accent-soft)", color: "var(--tg-accent)" }}
        >
          <ChevronLeft className="w-5 h-5" />
        </motion.button>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold" style={{ color: "var(--tg-text)" }}>Admin Panel</h2>
          <p className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: "var(--tg-text-tertiary)" }}>GNECT Control Center</p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "var(--tg-accent-soft)" }}>
          <Shield className="w-3.5 h-3.5" style={{ color: "var(--tg-accent)" }} />
          <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: "var(--tg-accent)" }}>Boss</span>
        </div>
      </div>

      {/* Tab bar with chip navigation */}
      <div
        className="shrink-0 flex items-center gap-1.5 px-3 py-2 overflow-x-auto"
        style={{
          background: "var(--tg-bg-secondary)",
          borderBottom: "1px solid var(--tg-border)",
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
        }}
      >
        {tabs.map((tab) => (
          <motion.button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            whileTap={{ scale: 0.95 }}
            className={`chip ${activeTab === tab.key ? "chip-active" : "chip-default"}`}
          >
            <tab.icon className="w-3 h-3" />
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto" style={{ WebkitOverflowScrolling: "touch" }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="h-full"
          >
            {activeTab === "dashboard" && <AdminDashboard />}
            {activeTab === "users" && <AdminUsers />}
            {activeTab === "reports" && <AdminReports />}
            {activeTab === "community" && <AdminCommunity />}
            {activeTab === "broadcasts" && <AdminBroadcasts />}
            {activeTab === "feedback" && <AdminFeedback />}
            {activeTab === "errors" && <AdminErrors />}
            {activeTab === "support" && <AdminSupport />}
            {activeTab === "log" && <AdminActionLog />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
