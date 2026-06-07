import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  // Auth API routes
  route("api/auth/me", "routes/api.auth.me.ts"),
  route("api/auth/login", "routes/api.auth.login.ts"),
  route("api/auth/register", "routes/api.auth.register.ts"),
  route("api/auth/logout", "routes/api.auth.logout.ts"),
  route("api/auth/check-nickname", "routes/api.auth.check-nickname.ts"),

  // Chat API routes
  route("api/chat/list", "routes/api.chat.list.ts"),
  route("api/chat/create", "routes/api.chat.create.ts"),
  route("api/chat/unread-count", "routes/api.chat.unread-count.ts"),
  route("api/chat/:chatId/messages", "routes/api.chat.$chatId.messages.ts"),
  route("api/chat/:chatId/send", "routes/api.chat.$chatId.send.ts"),
  route("api/chat/:chatId/typing", "routes/api.chat.$chatId.typing.ts"),
  route("api/chat/:chatId/mark-read", "routes/api.chat.$chatId.mark-read.ts"),
  route("api/chat/:chatId/mark-delivered", "routes/api.chat.$chatId.mark-delivered.ts"),
  route("api/chat/:chatId/delete", "routes/api.chat.$chatId.delete.ts"),
  route("api/chat/:chatId/unsend", "routes/api.chat.$chatId.unsend.ts"),
  route("api/chat/:chatId/ghost-delete", "routes/api.chat.$chatId.ghost-delete.ts"),
  route("api/chat/:chatId/self-destruct", "routes/api.chat.$chatId.self-destruct.ts"),
  route("api/chat/:chatId/view-once", "routes/api.chat.$chatId.view-once.ts"),
  route("api/chat/:chatId/upload-media", "routes/api.chat.$chatId.upload-media.ts"),

  // Profile API routes
  route("api/profile/update", "routes/api.profile.update.ts"),
  route("api/profile/tags", "routes/api.profile.tags.ts"),
  route("api/profile/update-tags", "routes/api.profile.update-tags.ts"),
  route("api/profile/photos", "routes/api.profile.photos.ts"),
  route("api/profile/upload-photo", "routes/api.profile.upload-photo.ts"),
  route("api/profile/delete-photo", "routes/api.profile.delete-photo.ts"),
  route("api/profile/view-status", "routes/api.profile.view-status.ts"),
  route("api/profile/update-status", "routes/api.profile.update-status.ts"),
  route("api/profile/update-role", "routes/api.profile.update-role.ts"),
  route("api/profile/not-today", "routes/api.profile.not-today.ts"),
  route("api/profile/online-status", "routes/api.profile.online-status.ts"),
  route("api/profile/save", "routes/api.profile.save.ts"),
  route("api/profile/:userId", "routes/api.profile.$userId.ts"),
  route("api/profile/:userId/unlock", "routes/api.profile.$userId.unlock.ts"),

  // Discover API routes
  route("api/discover/nearby", "routes/api.discover.nearby.ts"),
  route("api/discover/all", "routes/api.discover.all.ts"),

  // Block, Report, Ratings API routes
  route("api/block", "routes/api.block.ts"),
  route("api/report", "routes/api.report.ts"),
  route("api/ratings", "routes/api.ratings.ts"),

  // Community API routes
  route("api/community/posts", "routes/api.community.posts.ts"),
  route("api/community/posts/:postId", "routes/api.community.posts.$postId.ts"),
  route("api/community/posts/:postId/upvote", "routes/api.community.posts.$postId.upvote.ts"),
  route("api/community/posts/:postId/comments", "routes/api.community.posts.$postId.comments.ts"),
  route("api/community/posts/:postId/comments/:commentId", "routes/api.community.posts.$postId.comments.$commentId.ts"),
  route("api/community/posts/:postId/report", "routes/api.community.posts.$postId.report.ts"),
  route("api/community/daily-count", "routes/api.community.daily-count.ts"),

  // Admin API routes
  route("api/admin/dashboard", "routes/api.admin.dashboard.ts"),
  route("api/admin/users", "routes/api.admin.users.ts"),
  route("api/admin/users/:userId", "routes/api.admin.users.$userId.ts"),
  route("api/admin/users/:userId/ban", "routes/api.admin.users.$userId.ban.ts"),
  route("api/admin/users/:userId/premium", "routes/api.admin.users.$userId.premium.ts"),
  route("api/admin/reports", "routes/api.admin.reports.ts"),
  route("api/admin/reports/:reportId/action", "routes/api.admin.reports.$reportId.action.ts"),
  route("api/admin/community", "routes/api.admin.community.ts"),
  route("api/admin/community/:postId", "routes/api.admin.community.$postId.ts"),
  route("api/admin/community/:postId/pin", "routes/api.admin.community.$postId.pin.ts"),
  route("api/admin/broadcast", "routes/api.admin.broadcast.ts"),
  route("api/admin/broadcast/:broadcastId", "routes/api.admin.broadcast.$broadcastId.ts"),
  route("api/admin/feedback", "routes/api.admin.feedback.ts"),
  route("api/admin/feedback/:feedbackId", "routes/api.admin.feedback.$feedbackId.ts"),
  route("api/admin/errors", "routes/api.admin.errors.ts"),
  route("api/admin/errors/:errorId", "routes/api.admin.errors.$errorId.ts"),
  route("api/admin/errors/:errorId/resolve", "routes/api.admin.errors.$errorId.resolve.ts"),
  route("api/admin/support", "routes/api.admin.support.ts"),
  route("api/admin/support/:convId", "routes/api.admin.support.$convId.ts"),
  route("api/admin/support/:convId/reply", "routes/api.admin.support.$convId.reply.ts"),
  route("api/admin/support/:convId/close", "routes/api.admin.support.$convId.close.ts"),
  route("api/admin/support/:convId/delete", "routes/api.admin.support.$convId.delete.ts"),
  route("api/admin/support/:convId/delete-message", "routes/api.admin.support.$convId.delete-message.ts"),
  route("api/admin/action-log", "routes/api.admin.action-log.ts"),

  // Support API routes (user-facing)
  route("api/support/list", "routes/api.support.list.ts"),
  route("api/support/create", "routes/api.support.create.ts"),
  route("api/support/:convId/messages", "routes/api.support.$convId.messages.ts"),
  route("api/support/:convId/reply", "routes/api.support.$convId.reply.ts"),

  // Notifications API routes
  route("api/notifications/list", "routes/api.notifications.list.ts"),
  route("api/notifications/unread-count", "routes/api.notifications.unread-count.ts"),
  route("api/notifications/mark-read", "routes/api.notifications.mark-read.ts"),
  route("api/notifications/settings", "routes/api.notifications.settings.ts"),
  route("api/notifications/subscribe", "routes/api.notifications.subscribe.ts"),
  route("api/notifications/screenshot", "routes/api.notifications.screenshot.ts"),

  // Broadcasts API routes (user-facing)
  route("api/broadcasts/active", "routes/api.broadcasts.active.ts"),
  route("api/broadcasts/:broadcastId/acknowledge", "routes/api.broadcasts.$broadcastId.acknowledge.ts"),

  // Other API routes
  route("api/feedback", "routes/api.feedback.ts"),
  route("api/account/delete", "routes/api.account.delete.ts"),
  route("api/error-log", "routes/api.error-log.ts"),
  route("api/video/search", "routes/api.video.search.ts"),
] satisfies RouteConfig;
