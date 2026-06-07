// @ts-nocheck
// ============================================
// GNECT Discover Screen — Nearby & All Users
// Grid of user cards with filters
// Premium "Dark Bluish Telegram-Style"
// ============================================

import { useState, useEffect, useCallback, useRef, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, MapPin, Users, Search, Loader2, SlidersHorizontal, RotateCcw, ChevronDown, MessageCircle } from "lucide-react";
import { useAuthStore, authFetch, type User } from "~/lib/store";
import { ROLES, BODY_TYPES, AVAILABILITY_STATUSES, INTO_TAGS, MEDIA_LIMITS } from "~/lib/constants";
import { GeometricAvatar } from "~/components/geometric-avatar";
import { getMediaUrl } from "~/lib/media";

type DiscoverTab = "nearby" | "all";

interface DiscoverUser {
  id: string;
  nickname: string;
  age: number;
  region: string;
  role: string;
  body_type: string;
  availability: string;
  is_online: boolean;
  last_seen: string;
  street?: string | null;
  discretion_mode: boolean;
  status_text?: string | null;
  status_gradient?: string | null;
  created_at: string;
  photos: { id: string; catbox_url: string; is_face_pic: boolean; is_locked: boolean }[];
  into_tags: string[];
  is_saved: boolean;
  rating_avg: number;
  rating_count: number;
}

interface NearbyFilters {
  role: string;
  availability: string;
  bodyType: string;
  tag: string;
}

const DEFAULT_FILTERS: NearbyFilters = { role: "", availability: "", bodyType: "", tag: "" };

// ---- User Card ----
const UserCard = memo(function UserCard({
  user,
  currentUserId,
  onOpenChat,
}: {
  user: DiscoverUser;
  currentUserId: string;
  onOpenChat: (userId: string) => void;
}) {
  const photoUrl = user.photos?.[0]?.catbox_url ? getMediaUrl(user.photos[0].catbox_url) : null;

  return (
    <div className="surface-card-interactive p-4">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="relative shrink-0">
          {photoUrl ? (
            <img src={photoUrl ?? undefined} alt={user.nickname} className="w-16 h-16 rounded-2xl object-cover" />
          ) : (
            <GeometricAvatar nickname={user.nickname} size={64} className="rounded-2xl" />
          )}
          {user.is_online && (
            <span className="online-dot absolute -bottom-0.5 -right-0.5" />
          )}
        </div>
        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold truncate" style={{ color: "var(--tg-text)" }}>{user.nickname}</h3>
            <span className="text-xs" style={{ color: "var(--tg-text-secondary)" }}>{user.age}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="chip chip-default" style={{ fontSize: "10px", padding: "0.125rem 0.5rem" }}>{user.role}</span>
            <span className="chip chip-default" style={{ fontSize: "10px", padding: "0.125rem 0.5rem" }}>{user.availability}</span>
          </div>
          {/* Tags */}
          {user.into_tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {user.into_tags.slice(0, 3).map((tag) => (
                <span key={tag} className="chip chip-active" style={{ fontSize: "9px", padding: "0.125rem 0.4rem" }}>
                  {tag}
                </span>
              ))}
            </div>
          )}
          {/* Status */}
          {user.status_text && (
            <p className="text-xs mt-1.5 truncate" style={{ color: "var(--tg-text-secondary)" }}>{user.status_text}</p>
          )}
        </div>
        {/* Message button */}
        <button
          onClick={() => onOpenChat(user.id)}
          className="h-9 w-9 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition-transform"
          style={{ background: "var(--tg-accent-soft)", color: "var(--tg-accent)" }}
          aria-label={`Message ${user.nickname}`}
        >
          <MessageCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});

// ---- Dropdown Filter ----
const DropdownFilter = memo(function DropdownFilter({
  label, value, onChange, options, placeholder = "All",
}: {
  label: string; value: string; onChange: (v: string) => void; options: readonly string[]; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div className="relative space-y-1.5" ref={ref}>
      <span
        className="px-0.5 uppercase font-semibold"
        style={{ fontSize: "10px", color: "var(--tg-text-secondary)", letterSpacing: "0.06em" }}
      >
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="input-base flex items-center justify-between gap-2 text-left"
        style={{
          borderColor: value ? "var(--tg-accent)" : "var(--tg-border)",
          background: value ? "var(--tg-accent-soft)" : "var(--tg-bg-secondary)",
          color: value ? "var(--tg-accent)" : "var(--tg-text)",
          fontWeight: value ? 500 : 400,
        }}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown
          className="w-4 h-4 shrink-0 transition-transform"
          style={{ color: "var(--tg-text-secondary)", transform: open ? "rotate(180deg)" : "rotate(0)" }}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 z-50 mt-1 min-w-[160px] max-h-60 overflow-y-auto rounded-xl border shadow-lg"
            style={{ background: "var(--tg-surface)", borderColor: "var(--tg-border)" }}
          >
            <button type="button" onClick={() => { onChange(""); setOpen(false) }}
              className="w-full px-3 py-2.5 text-sm text-left transition-colors"
              style={{
                background: !value ? "var(--tg-accent-soft)" : "transparent",
                color: !value ? "var(--tg-accent)" : "var(--tg-text)",
                fontWeight: !value ? 500 : 400,
              }}
            >All</button>
            {options.map((opt) => (
              <button key={opt} type="button" onClick={() => { onChange(opt === value ? "" : opt); setOpen(false) }}
                className="w-full px-3 py-2.5 text-sm text-left transition-colors"
                style={{
                  background: opt === value ? "var(--tg-accent-soft)" : "transparent",
                  color: opt === value ? "var(--tg-accent)" : "var(--tg-text)",
                  fontWeight: opt === value ? 500 : 400,
                }}
              >{opt}</button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

// ---- Main Component ----
export function DiscoverScreen({ onOpenChat }: { onOpenChat?: (userId: string) => void }) {
  const { user: currentUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<DiscoverTab>("nearby");
  const [nearbyUsers, setNearbyUsers] = useState<DiscoverUser[]>([]);
  const [allUsers, setAllUsers] = useState<DiscoverUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [allSearch, setAllSearch] = useState("");
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [filters, setFilters] = useState<NearbyFilters>(DEFAULT_FILTERS);

  const activeFilterCount = [filters.role, filters.availability, filters.bodyType, filters.tag].filter(Boolean).length;

  // Fetch nearby
  const fetchNearby = useCallback(async () => {
    if (!currentUser) return;
    try {
      const params = new URLSearchParams();
      params.set("limit", "20");
      if (filters.role) params.set("role", filters.role);
      if (filters.availability) params.set("availability", filters.availability);
      if (filters.bodyType) params.set("bodyType", filters.bodyType);
      if (filters.tag) params.set("tag", filters.tag);
      const res = await authFetch(`/api/discover/nearby?${params.toString()}`);
      const data = await res.json();
      if (data.ok) setNearbyUsers(data.data || []);
    } catch { /* silent */ }
  }, [currentUser, filters]);

  // Fetch all
  const fetchAll = useCallback(async () => {
    if (!currentUser) return;
    try {
      const params = new URLSearchParams();
      params.set("limit", "20");
      if (allSearch) params.set("search", allSearch);
      const res = await authFetch(`/api/discover/all?${params.toString()}`);
      const data = await res.json();
      if (data.ok) setAllUsers(data.data || []);
    } catch { /* silent */ }
  }, [currentUser, allSearch]);

  useEffect(() => {
    if (activeTab === "nearby") { setLoading(true); fetchNearby().finally(() => setLoading(false)); }
  }, [activeTab, fetchNearby, filters]);

  useEffect(() => {
    if (activeTab === "all") { setLoading(true); fetchAll().finally(() => setLoading(false)); }
  }, [activeTab, fetchAll]);

  const handleOpenChat = useCallback((userId: string) => {
    onOpenChat?.(userId);
  }, [onOpenChat]);

  return (
    <div className="h-full flex flex-col">
      {/* ---- Tab Bar ---- */}
      <div
        className="flex items-center shrink-0"
        style={{ borderBottom: "1px solid var(--tg-border)" }}
      >
        <div className="flex-1 flex items-center justify-center relative">
          <button onClick={() => setActiveTab("nearby")}
            className={`chip ${activeTab === "nearby" ? "chip-active" : "chip-default"} flex items-center gap-1`}
            style={{ padding: "0.375rem 0.875rem", margin: "0.5rem 0.25rem" }}
          >
            <MapPin className="w-3 h-3" /> Nearby
          </button>
          <button type="button" onClick={() => setFiltersVisible(!filtersVisible)}
            className="relative h-7 w-7 rounded-full flex items-center justify-center transition-colors"
            style={{
              background: filtersVisible ? "var(--tg-accent-soft)" : "transparent",
              color: filtersVisible ? "var(--tg-accent)" : "var(--tg-text-secondary)",
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {activeFilterCount > 0 && (
              <span className="badge absolute -top-1 -right-1" style={{ fontSize: "7px" }}>
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
        <button onClick={() => setActiveTab("all")}
          className={`chip ${activeTab === "all" ? "chip-active" : "chip-default"} flex items-center gap-1`}
          style={{ padding: "0.375rem 0.875rem", margin: "0.5rem 0.25rem", flex: 1, justifyContent: "center" }}
        >
          <Users className="w-3 h-3" /> All Users
        </button>
      </div>

      {/* ---- Filters ---- */}
      {activeTab === "nearby" && (
        <AnimatePresence>
          {filtersVisible && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 overflow-hidden"
              style={{ borderBottom: "1px solid var(--tg-border)", background: "var(--tg-bg)" }}
            >
              <div className="surface-card p-4 mx-3 my-2">
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <DropdownFilter label="Role" value={filters.role} onChange={(v) => setFilters((p) => ({ ...p, role: v }))} options={ROLES} placeholder="All Roles" />
                  <DropdownFilter label="Availability" value={filters.availability} onChange={(v) => setFilters((p) => ({ ...p, availability: v }))} options={[...AVAILABILITY_STATUSES]} placeholder="All Status" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <DropdownFilter label="Body Type" value={filters.bodyType} onChange={(v) => setFilters((p) => ({ ...p, bodyType: v }))} options={BODY_TYPES} placeholder="All Types" />
                  <DropdownFilter label="Into Tag" value={filters.tag} onChange={(v) => setFilters((p) => ({ ...p, tag: v }))} options={INTO_TAGS} placeholder="All Tags" />
                </div>
                {activeFilterCount > 0 && (
                  <button onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="btn-ghost mt-3 text-xs"
                    style={{ color: "var(--tg-accent)" }}
                  >
                    <RotateCcw className="w-3 h-3" /> Reset all
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* ---- All Users search ---- */}
      {activeTab === "all" && (
        <div className="px-4 py-2.5 shrink-0" style={{ borderBottom: "1px solid var(--tg-border)" }}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--tg-text-tertiary)" }} />
            <input
              placeholder="Search by nickname..."
              value={allSearch}
              onChange={(e) => setAllSearch(e.target.value.slice(0, 20))}
              className="input-base"
              style={{ paddingLeft: "2.25rem" }}
            />
          </div>
        </div>
      )}

      {/* ---- Content ---- */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--tg-accent)" }} />
          </div>
        ) : (activeTab === "nearby" ? nearbyUsers : allUsers).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ background: "var(--tg-accent-soft)" }}
            >
              <Compass className="w-7 h-7" style={{ color: "var(--tg-accent)" }} />
            </div>
            <h3 className="text-base font-semibold" style={{ color: "var(--tg-text)" }}>
              {activeFilterCount > 0 || allSearch ? "No matches" : "No one nearby right now"}
            </h3>
            <p className="text-xs text-center max-w-xs" style={{ color: "var(--tg-text-secondary)" }}>They&apos;ll come</p>
          </div>
        ) : (
          <div className="px-3 space-y-2.5 py-3 pb-20">
            {(activeTab === "nearby" ? nearbyUsers : allUsers).map((u) => (
              <UserCard key={u.id} user={u} currentUserId={currentUser?.id || ""} onOpenChat={handleOpenChat} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
