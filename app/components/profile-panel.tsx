// @ts-nocheck
// ============================================
// GNECT Profile Panel — Full profile editor
// Premium "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { X, Shield, Star, ChevronRight, Camera, Eye, EyeOff, Trash2, Loader2, Pencil, MapPin, Tag, MessageCircle, Dumbbell, LogOut, Clock, Zap } from "lucide-react";
import { useAuthStore, authFetch, type User } from "~/lib/store";
import { ROLES, BODY_TYPES, INTO_TAGS, AVAILABILITY_STATUSES, MEDIA_LIMITS, STATUS_PRESETS, STATUS_DURATIONS, SAFE_PAGES } from "~/lib/constants";
import { getMediaUrl } from "~/lib/media";
import { GeometricAvatar } from "~/components/geometric-avatar";
import { toast } from "sonner";

interface ProfilePanelProps {
  onClose: () => void;
}

type Section = "bio" | "physical" | "tags" | "availability" | "privacy" | "status" | null;

interface OwnPhoto {
  id: string;
  catbox_url: string;
  is_face_pic: boolean;
  is_locked: boolean;
  upload_order: number;
}

function SectionCard({ icon, label, value, isOpen, onToggle, children }: {
  icon: React.ReactNode; label: string; value: string; isOpen: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="surface-card overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center gap-3 p-4 text-left transition-colors" style={{ background: isOpen ? "var(--tg-accent-soft)" : "transparent" }}>
        <div style={{ color: "var(--tg-accent)" }}>{icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium" style={{ color: "var(--tg-text)" }}>{label}</p>
          <p className="text-xs truncate mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>{value}</p>
        </div>
        <ChevronRight
          className="w-4 h-4 transition-transform"
          style={{ color: "var(--tg-text-secondary)", transform: isOpen ? "rotate(90deg)" : "rotate(0deg)" }}
        />
      </button>
      <motion.div initial={false} animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
        {isOpen && <div className="px-4 pb-4 pt-1">{children}</div>}
      </motion.div>
    </div>
  );
}

export function ProfilePanel({ onClose }: ProfilePanelProps) {
  const { user, setUser, clearUser } = useAuthStore();
  const [openSection, setOpenSection] = useState<Section>(null);
  const [bio, setBio] = useState(user?.bio ?? "");
  const [role, setRole] = useState(user?.role ?? "Versatile");
  const [bodyType, setBodyType] = useState(user?.bodyType ?? "Average");
  const [tags, setTags] = useState<string[]>([]);
  const [avail, setAvail] = useState(user?.availability ?? "Not Now");
  const [discretion, setDiscretion] = useState(user?.discretionMode ?? false);
  const [notToday, setNotToday] = useState(user?.notToday ?? false);
  const [statusText, setStatusText] = useState(user?.statusText ?? "");
  const [statusDuration, setStatusDuration] = useState("24h");
  const [saving, setSaving] = useState<string | null>(null);
  const [photos, setPhotos] = useState<OwnPhoto[]>([]);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);
  const [showCucumber, setShowCucumber] = useState(user?.showCucumber ?? false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Fetch tags and photos
  useEffect(() => {
    authFetch("/api/profile/tags").then((r) => r.json()).then((d) => { if (d.ok) setTags(d.data); }).catch(() => {});
    authFetch("/api/profile/photos").then((r) => r.json()).then((d) => { if (d.ok) setPhotos(d.data); }).catch(() => {});
  }, []);

  useEffect(() => { return () => { timers.current.forEach((t) => clearTimeout(t)); }; }, []);

  const refreshUser = useCallback(async () => {
    const res = await authFetch("/api/auth/me");
    const d = await res.json();
    if (d.ok && d.user) setUser(d.user as User);
  }, [setUser]);

  const save = useCallback((key: string, endpoint: string, method: string, body: object) => {
    const existing = timers.current.get(key);
    if (existing) clearTimeout(existing);
    timers.current.set(key, setTimeout(async () => {
      setSaving(key);
      try {
        const res = await authFetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await res.json();
        if (data.ok) { toast.success("Saved"); await refreshUser(); }
        else { toast.error(data.error || "Save failed"); }
      } catch { toast.error("Network error"); }
      finally { setSaving(null); }
    }, 500));
  }, [refreshUser]);

  const onBio = (v: string) => { if (v.length <= 300) { setBio(v); save("bio", "/api/profile/update", "POST", { bio: v }); } };
  const onBody = (v: string) => { setBodyType(v); save("body", "/api/profile/update", "POST", { body_type: v }); };
  const onRole = (v: string) => { setRole(v); save("role", "/api/profile/update-role", "POST", { role: v }); };
  const onTag = (tag: string) => {
    const next = tags.includes(tag) ? tags.filter((t) => t !== tag) : tags.length < MEDIA_LIMITS.MAX_INTO_TAGS ? [...tags, tag] : tags;
    setTags(next);
    save("tags", "/api/profile/update-tags", "POST", { tags: next });
  };
  const onAvail = (v: string) => { setAvail(v); save("avail", "/api/profile/update", "POST", { availability: v }); };
  const onDiscretion = (v: boolean) => { setDiscretion(v); save("discretion", "/api/profile/update", "POST", { discretion_mode: v }); };
  const onNotToday = (v: boolean) => { setNotToday(v); save("ntd", "/api/profile/not-today", "POST", { activate: v }); };
  const onStatusText = (v: string) => {
    if (v.length <= 100) {
      setStatusText(v);
      save("status", "/api/profile/update-status", "POST", { status_text: v || null, duration: statusDuration });
    }
  };

  const onPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("Only JPEG, PNG, and WebP images allowed"); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("Photo must be under 2MB"); return; }
    const maxPhotos = MEDIA_LIMITS.MAX_FREE_PROFILE_PHOTOS;
    if (photos.length >= maxPhotos) { toast.error(`Photo limit reached (${maxPhotos} max)`); return; }
    const formData = new FormData();
    formData.append("photo", file);
    try {
      setSaving("photo");
      const res = await authFetch("/api/profile/upload-photo", { method: "POST", body: formData });
      const data = await res.json();
      if (data.ok) {
        toast.success("Photo uploaded!");
        const photosRes = await authFetch("/api/profile/photos");
        const photosData = await photosRes.json();
        if (photosData.ok) setPhotos(photosData.data);
      } else { toast.error(data.error || "Upload failed"); }
    } catch { toast.error("Network error"); }
    finally { setSaving(null); if (photoInputRef.current) photoInputRef.current.value = ""; }
  };

  const onDeletePhoto = async (photoId: string) => {
    if (deletingPhotoId) return;
    setDeletingPhotoId(photoId);
    try {
      const res = await authFetch("/api/profile/delete-photo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photoId }) });
      const data = await res.json();
      if (data.ok) { toast.success("Photo deleted"); setPhotos((prev) => prev.filter((p) => p.id !== photoId)); }
      else { toast.error(data.error || "Delete failed"); }
    } catch { toast.error("Network error"); }
    finally { setDeletingPhotoId(null); }
  };

  const onLogout = async () => {
    await authFetch("/api/auth/logout", { method: "POST" });
    clearUser();
    onClose();
  };

  const isAdmin = user?.isAdmin;
  const since = user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";
  const maxPhotos = MEDIA_LIMITS.MAX_FREE_PROFILE_PHOTOS;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "var(--tg-bg)" }}
    >
      {/* ---- Glass Header ---- */}
      <div className="glass shrink-0 flex items-center gap-3 px-4 py-3">
        <button onClick={onClose}
          className="h-10 w-10 rounded-full flex items-center justify-center transition-colors"
          style={{ background: "var(--tg-surface)" }}
        >
          <X className="h-5 w-5" style={{ color: "var(--tg-text)" }} />
        </button>
        <h2 className="text-lg font-semibold flex-1 gradient-text">Profile</h2>
        {saving && (
          <span className="text-xs animate-pulse-soft font-medium" style={{ color: "var(--tg-accent)" }}>
            Saving...
          </span>
        )}
      </div>

      {/* ---- Scrollable Content ---- */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Profile Hero Card */}
        <div className="px-4 pt-8 pb-5">
          <div className="flex flex-col items-center text-center">
            {/* Avatar with accent border */}
            <div className="relative mb-4">
              <button
                onClick={() => { if (photos.length < maxPhotos) photoInputRef.current?.click(); else toast.error(`Photo limit (${maxPhotos})`); }}
                className="relative group w-24 h-24 rounded-full overflow-hidden active:scale-95 transition-transform"
                style={{ border: "3px solid var(--tg-accent)", padding: "2px" }}
              >
                {photos.length > 0 && getMediaUrl(photos[0].catbox_url) ? (
                  <>
                    <img src={getMediaUrl(photos[0].catbox_url) ?? undefined} alt="Profile" className="w-full h-full object-cover rounded-full" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center rounded-full">
                      <Camera className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </>
                ) : (
                  <>
                    <GeometricAvatar nickname={user?.nickname || ""} size={88} className="rounded-full" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center rounded-full">
                      <Camera className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </>
                )}
              </button>
              {/* Camera button overlay */}
              <div
                className="absolute -bottom-1 -right-1 rounded-full w-8 h-8 flex items-center justify-center"
                style={{ background: "var(--tg-accent)", border: "3px solid var(--tg-bg)" }}
              >
                <Camera className="w-3.5 h-3.5" style={{ color: "var(--tg-bg)" }} />
              </div>
            </div>
            {/* Nickname */}
            <h3 className="text-xl font-bold" style={{ color: "var(--tg-text)" }}>{user?.nickname}</h3>
            {/* Role + Premium chips */}
            <div className="flex items-center gap-2 mt-2">
              <span className="chip chip-default" style={{ fontSize: "0.6875rem" }}>{role}</span>
              {user?.isPremium || user?.isPremiumFree ? (
                <span className="chip chip-active" style={{ fontSize: "0.6875rem" }}>
                  <Star className="w-3 h-3" /> Premium
                </span>
              ) : null}
            </div>
            {/* Meta */}
            <p className="mt-2 text-xs" style={{ color: "var(--tg-text-secondary)" }}>
              {user?.age} yrs · {user?.region} · Since {since}
            </p>
          </div>
        </div>

        {/* ---- Photo Grid ---- */}
        {!isAdmin && (
          <div className="px-4 pb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium" style={{ color: "var(--tg-text-secondary)" }}>Photos {photos.length}/{maxPhotos}</span>
              {saving === "photo" && <span className="text-xs animate-pulse-soft font-medium" style={{ color: "var(--tg-accent)" }}>Uploading...</span>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {photos.slice(0, maxPhotos).map((photo) => (
                <div key={photo.id} className="relative aspect-square rounded-2xl overflow-hidden group" style={{ background: "var(--tg-surface)" }}>
                  <img src={getMediaUrl(photo.catbox_url) ?? undefined} alt="Photo" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button onClick={() => onDeletePhoto(photo.id)} disabled={!!deletingPhotoId}
                      className="h-10 w-10 rounded-full flex items-center justify-center active:scale-90 transition-transform"
                      style={{ background: "var(--tg-danger)" }}
                    >
                      {deletingPhotoId === photo.id ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Trash2 className="w-5 h-5 text-white" />}
                    </button>
                  </div>
                </div>
              ))}
              {photos.length < maxPhotos && (
                <button onClick={() => photoInputRef.current?.click()}
                  className="aspect-square rounded-2xl flex items-center justify-center active:scale-95 transition-all"
                  style={{
                    background: "var(--tg-surface)",
                    border: "2px dashed var(--tg-border)",
                  }}
                >
                  <Camera className="w-6 h-6" style={{ color: "var(--tg-text-tertiary)" }} />
                </button>
              )}
            </div>
            <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPhotoUpload} className="hidden" />
          </div>
        )}

        {/* ---- Sections ---- */}
        <div className="px-4 space-y-2.5 pb-10">
          {/* Bio */}
          {!isAdmin && (
            <SectionCard icon={<Pencil className="w-4 h-4" />} label="Bio" value={bio ? (bio.length > 40 ? bio.slice(0, 40) + "..." : bio) : "Tap to add"} isOpen={openSection === "bio"} onToggle={() => setOpenSection(openSection === "bio" ? null : "bio")}>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-xs" style={{ color: "var(--tg-text-secondary)" }}>About you</span>
                  <span className="text-xs" style={{ color: "var(--tg-text-secondary)" }}>{bio.length}/300</span>
                </div>
                <textarea value={bio} onChange={(e) => onBio(e.target.value)}
                  className="w-full rounded-xl p-3 text-sm resize-none focus:outline-none transition-colors"
                  style={{
                    background: "var(--tg-bg-secondary)",
                    border: "1px solid var(--tg-border)",
                    color: "var(--tg-text)",
                    borderRadius: "var(--radius-xl)",
                  }}
                  rows={3} placeholder="Tell others about yourself..."
                />
              </div>
            </SectionCard>
          )}

          {/* Status */}
          {!isAdmin && (
            <SectionCard icon={<MessageCircle className="w-4 h-4" />} label="Status" value={statusText || "Tap to add"} isOpen={openSection === "status"} onToggle={() => setOpenSection(openSection === "status" ? null : "status")}>
              <div className="space-y-3">
                <input value={statusText} onChange={(e) => onStatusText(e.target.value)}
                  className="input-base"
                  placeholder="e.g. Looking for fun tonight"
                  maxLength={100}
                />
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_DURATIONS.map((d) => (
                    <button key={d.value} onClick={() => { setStatusDuration(d.value); if (statusText) save("status", "/api/profile/update-status", "POST", { status_text: statusText, duration: d.value }); }}
                      className={`chip ${statusDuration === d.value ? "chip-active" : "chip-default"}`}
                      style={{ fontSize: "10px" }}
                    ><Clock className="w-3 h-3 inline mr-0.5" />{d.label}</button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_PRESETS.slice(0, 5).map((preset) => (
                    <button key={preset.text} onClick={() => { setStatusText(preset.text); setStatusDuration(preset.duration); save("status", "/api/profile/update-status", "POST", { status_text: preset.text, duration: preset.duration }); }}
                      className="chip chip-default"
                      style={{ fontSize: "10px" }}
                    >{preset.text.length > 20 ? preset.text.slice(0, 19) + "…" : preset.text}</button>
                  ))}
                </div>
              </div>
            </SectionCard>
          )}

          {/* Physical */}
          {!isAdmin && (
            <SectionCard icon={<Dumbbell className="w-4 h-4" />} label="Physical" value={`${role} · ${bodyType}`} isOpen={openSection === "physical"} onToggle={() => setOpenSection(openSection === "physical" ? null : "physical")}>
              <div className="space-y-4">
                <div>
                  <span className="text-xs mb-2 block font-medium" style={{ color: "var(--tg-text-secondary)" }}>Role</span>
                  <div className="flex flex-wrap gap-2">
                    {ROLES.map((r) => (
                      <button key={r} onClick={() => onRole(r)}
                        className={`chip ${r === role ? "chip-active" : "chip-default"}`}
                        style={{ fontSize: "0.6875rem" }}
                      >{r}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-xs mb-2 block font-medium" style={{ color: "var(--tg-text-secondary)" }}>Body Type</span>
                  <div className="flex flex-wrap gap-2">
                    {BODY_TYPES.map((bt) => (
                      <button key={bt} onClick={() => onBody(bt)}
                        className={`chip ${bt === bodyType ? "chip-active" : "chip-default"}`}
                        style={{ fontSize: "0.6875rem" }}
                      >{bt}</button>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>
          )}

          {/* Tags */}
          {!isAdmin && (
            <SectionCard icon={<Tag className="w-4 h-4" />} label={`Into Tags (${tags.length}/${MEDIA_LIMITS.MAX_INTO_TAGS})`} value={tags.length > 0 ? tags.slice(0, 3).join(", ") + (tags.length > 3 ? "..." : "") : "Tap to choose"} isOpen={openSection === "tags"} onToggle={() => setOpenSection(openSection === "tags" ? null : "tags")}>
              <div className="flex flex-wrap gap-2">
                {INTO_TAGS.map((tag) => (
                  <button key={tag} onClick={() => onTag(tag)}
                    className={`chip ${tags.includes(tag) ? "chip-active" : "chip-default"}`}
                    style={{ fontSize: "0.6875rem" }}
                  >{tag}</button>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Availability */}
          {!isAdmin && (
            <SectionCard icon={<MapPin className="w-4 h-4" />} label="Availability" value={avail} isOpen={openSection === "availability"} onToggle={() => setOpenSection(openSection === "availability" ? null : "availability")}>
              <div className="flex flex-wrap gap-2">
                {AVAILABILITY_STATUSES.map((s) => (
                  <button key={s} onClick={() => onAvail(s)}
                    className={`chip ${s === avail ? "chip-active" : "chip-default"}`}
                    style={{ fontSize: "0.6875rem" }}
                  >{s}</button>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Privacy */}
          <SectionCard icon={discretion ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} label="Privacy" value={discretion ? "Discretion ON" : "Discretion OFF"} isOpen={openSection === "privacy"} onToggle={() => setOpenSection(openSection === "privacy" ? null : "privacy")}>
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium" style={{ color: "var(--tg-text)" }}>Discretion Mode</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>Blur face photos by default</p>
                </div>
                <button onClick={() => onDiscretion(!discretion)}
                  className="relative w-12 h-7 rounded-full transition-colors"
                  style={{ background: discretion ? "var(--tg-accent)" : "var(--tg-border)" }}
                >
                  <span
                    className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform"
                    style={{ transform: discretion ? "translateX(1.25rem)" : "translateX(0)" }}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium" style={{ color: "var(--tg-text)" }}>Not Today</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>Hide your profile for 24 hours</p>
                </div>
                <button onClick={() => onNotToday(!notToday)}
                  className="relative w-12 h-7 rounded-full transition-colors"
                  style={{ background: notToday ? "var(--tg-accent)" : "var(--tg-border)" }}
                >
                  <span
                    className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform"
                    style={{ transform: notToday ? "translateX(1.25rem)" : "translateX(0)" }}
                  />
                </button>
              </div>
            </div>
          </SectionCard>

          {/* ---- Logout Button ---- */}
          <button onClick={onLogout}
            className="w-full flex items-center gap-3 p-4 rounded-2xl transition-colors text-left active:scale-[0.98]"
            style={{
              background: "var(--tg-surface)",
              border: "1px solid var(--tg-border)",
            }}
          >
            <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--tg-danger-soft)" }}>
              <LogOut className="w-5 h-5" style={{ color: "var(--tg-danger)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: "var(--tg-danger)" }}>Sign Out</p>
            </div>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
