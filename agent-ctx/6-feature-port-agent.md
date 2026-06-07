
---

Task ID: 6
Agent: Feature Port Agent
Task: Port remaining features from old GNECT to new Remix (React Router v7) on Cloudflare Workers

Work Log:
- Read all old project source files: community, admin, support, notifications, broadcasts, feedback, error-log, video search, account deletion
- Read all old API routes (40+ routes) and UI components (20+ components)
- Read current project structure: schema, auth, db, store, load-context, rate-limit, validation, data-store
- Created server utilities:
  - `app/lib/admin-helpers.server.ts` — checkAdmin(), logAdminAction(), simpleHash()
  - `app/lib/notifications.server.ts` — createNotificationWithDb(), notifyAdmins()
- Created 47 new API route files:
  - Community (7): posts CRUD, upvote, comments, report, daily-count
  - Admin (21): dashboard, users, ban, premium, reports, community moderation, broadcasts, feedback, errors, support DMs, action log
  - Support (4): list, create, messages, reply
  - Notifications (6): list, unread-count, mark-read, settings, subscribe, screenshot
  - Broadcasts (2): active, acknowledge
  - Other (4): feedback, account delete, error-log, video search
- Created 20 UI component files:
  - Community: community-screen, post-card, post-detail-view, create-post-sheet
  - Admin: admin-panel, admin-dashboard, admin-users, admin-reports, admin-community, admin-broadcasts, admin-feedback, admin-errors, admin-support, admin-action-log
  - Support: support-screen
  - Other: feedback-form, star-rating, account-deletion, broadcast-overlay, error-boundary, video-screen
- Updated `app/components/app-shell.tsx`:
  - Added Community tab with Users icon
  - Added Support tab with LifeBuoy icon
  - Added Admin panel button (for admin users only) in header
  - Added BroadcastOverlay for admin broadcast popups
  - Added notification unread count fetching
  - Changed Screen type to include "community" | "support"
- Updated `app/routes.ts`:
  - Added all 47 new API routes to the route configuration
- Created `app/hooks/use-notification-socket.ts`:
  - Socket.io hook for real-time notification updates
  - Auto-join user's notification room
  - Mark-as-read functionality
- All routes use Drizzle ORM syntax (NOT Prisma) for D1 database queries
- All admin routes check `is_admin` before allowing access
- Community posts are anonymous (no nickname shown)
- Self-destruct timers on community posts (auto_delete_at)
- Support DMs are between user and admin
- Error logging stores client-side + server-side errors with deduplication
- Broadcast system targets users by country/region
- Telegram dark theme used for ALL components

Stage Summary:
- 47 new API route files created
- 20 new UI component files created
- 2 server utility files created
- 1 hook file created
- App shell updated with Community, Support, and Admin tabs
- routes.ts updated with all new API routes
- Database schema already included all required tables (no migration needed)
- Total API routes: 85 (38 existing + 47 new)
- Total components: 32+
