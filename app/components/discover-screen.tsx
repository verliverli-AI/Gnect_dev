// @ts-nocheck
// ============================================
// GNECT Discover Screen — Nearby & All Users
// Grid of user cards with filters
// ============================================

import { useState, useEffect, useCallback, useRef, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, MapPin, Users, Search, Loader2, SlidersHorizontal, RotateCcw, ChevronDown } from "lucide-react";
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
    <div className="rounded-2xl border border-[var(--tg-border)] bg-[var(--tg-surface)] p-3 transition-all active:scale-[0.98]">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="relative shrink-0">
          {photoUrl ? (
            <img src={photoUrl ?? undefined} alt={user.nickname} className="w-16 h-16 rounded-xl object-cover" />
          ) : (
            <GeometricAvatar nickname={user.nickname} size={64} className="rounded-xl" />
          )}
          {user.is_online && (
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[var(--tg-green)] border-2 border-[var(--tg-surface)]" />
          )}
        </div>
        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--tg-text)] truncate">{user.nickname}</h3>
            <span className="text-xs text-[var(--tg-text-secondary)]">{user.age}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-xs text-[var(--tg-text-secondary)]">{user.role}</span>
            <span className="text-[var(--tg-text-secondary)] opacity-40">·</span>
            <span className="text-xs text-[var(--tg-text-secondary)]">{user.availability}</span>
          </div>
          {/* Tags */}
          {user.into_tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {user.into_tags.slice(0, 3).map((tag) => (
                <span key={tag} className="px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-primary/10 text-primary">
                  {tag}
                </span>
              ))}
            </div>
          )}
          {/* Status */}
          {user.status_text && (
            <p className="text-xs text-[var(--tg-text-secondary)] mt-1 truncate">{user.status_text}</p>
          )}
        </div>
        {/* Message button */}
        <button
          onClick={() => onOpenChat(user.id)}
          className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 active:scale-90 transition-transform"
          aria-label={`Message ${user.nickname}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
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
    <div className="relative space-y-1" ref={ref}>
      <span className="text-[10px] font-semibold text-[var(--tg-text-secondary)] uppercase tracking-wider px-0.5">{label}</span>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full h-10 px-3 rounded-xl border text-sm text-left flex items-center justify-between gap-2 transition-colors ${
          value ? "border-primary/30 bg-primary/5 text-primary font-medium" : "border-[var(--tg-border)] bg-[var(--tg-surface)] text-[var(--tg-text)]"
        }`}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown className={`w-4 h-4 shrink-0 text-[var(--tg-text-secondary)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="absolute left-0 right-0 z-50 mt-1 min-w-[160px] max-h-60 overflow-y-auto rounded-xl border bg-[var(--tg-surface)] shadow-lg"
          >
            <button type="button" onClick={() => { onChange(""); setOpen(false) }}
              className={`w-full px-3 py-2.5 text-sm text-left hover:bg-primary/10 transition-colors ${!value ? "bg-primary/10 text-primary font-medium" : "text-[var(--tg-text)]"}`}
            >All</button>
            {options.map((opt) => (
              <button key={opt} type="button" onClick={() => { onChange(opt === value ? "" : opt); setOpen(false) }}
                className={`w-full px-3 py-2.5 text-sm text-left hover:bg-primary/10 transition-colors ${opt === value ? "bg-primary/10 text-primary font-medium" : "text-[var(--tg-text)]"}`}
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
      {/* Tab Bar */}
      <div className="flex items-center border-b border-[var(--tg-border)] shrink-0">
        <div className="flex-1 flex items-center justify-center relative">
          <button onClick={() => setActiveTab("nearby")}
            className={`flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors ${activeTab === "nearby" ? "text-primary" : "text-[var(--tg-text-secondary)]"}`}
          >
            <MapPin className="w-3.5 h-3.5" /> Nearby
          </button>
          <button type="button" onClick={() => setFiltersVisible(!filtersVisible)}
            className={`relative h-6 w-6 rounded-full flex items-center justify-center transition-colors ${filtersVisible ? "bg-primary/20 text-primary" : "text-[var(--tg-text-secondary)]"}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-primary text-primary-foreground text-[8px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
          {activeTab === "nearby" && <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-full" />}
        </div>
        <button onClick={() => setActiveTab("all")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors relative ${activeTab === "all" ? "text-primary" : "text-[var(--tg-text-secondary)]"}`}
        >
          <Users className="w-3.5 h-3.5" /> All Users
          {activeTab === "all" && <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-full" />}
        </button>
      </div>

      {/* Filters */}
      {activeTab === "nearby" && (
        <AnimatePresence>
          {filtersVisible && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="shrink-0 border-b border-[var(--tg-border)] bg-[var(--tg-bg)]"
            >
              <div className="px-3 py-2.5">
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <DropdownFilter label="Role" value={filters.role} onChange={(v) => setFilters((p) => ({ ...p, role: v }))} options={ROLES} placeholder="All Roles" />
                  <DropdownFilter label="Availability" value={filters.availability} onChange={(v) => setFilters((p) => ({ ...p, availability: v }))} options={[...AVAILABILITY_STATUSES]} placeholder="All Status" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <DropdownFilter label="Body Type" value={filters.bodyType} onChange={(v) => setFilters((p) => ({ ...p, bodyType: v }))} options={BODY_TYPES} placeholder="All Types" />
                  <DropdownFilter label="Into Tag" value={filters.tag} onChange={(v) => setFilters((p) => ({ ...p, tag: v }))} options={INTO_TAGS} placeholder="All Tags" />
                </div>
                {activeFilterCount > 0 && (
                  <button onClick={() => setFilters(DEFAULT_FILTERS)} className="flex items-center gap-1 text-[10px] text-primary font-medium mt-2 hover:underline">
                    <RotateCcw className="w-3 h-3" /> Reset all
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* All Users search */}
      {activeTab === "all" && (
        <div className="px-4 py-2 shrink-0 border-b border-[var(--tg-border)]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--tg-text-secondary)]" />
            <input
              placeholder="Search by nickname..."
              value={allSearch}
              onChange={(e) => setAllSearch(e.target.value.slice(0, 20))}
              className="w-full pl-9 h-10 rounded-xl bg-[var(--tg-surface)] border border-[var(--tg-border)] text-sm text-[var(--tg-text)] placeholder:text-[var(--tg-text-secondary)] focus:border-primary/40 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (activeTab === "nearby" ? nearbyUsers : allUsers).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Compass className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-base font-semibold text-[var(--tg-text)]">
              {activeFilterCount > 0 || allSearch ? "No matches" : "No one nearby right now"}
            </h3>
            <p className="text-xs text-[var(--tg-text-secondary)] text-center max-w-xs">They&apos;ll come</p>
          </div>
        ) : (
          <div className="px-4 space-y-2.5 py-3 pb-20">
            {(activeTab === "nearby" ? nearbyUsers : allUsers).map((u) => (
              <UserCard key={u.id} user={u} currentUserId={currentUser?.id || ""} onOpenChat={handleOpenChat} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
