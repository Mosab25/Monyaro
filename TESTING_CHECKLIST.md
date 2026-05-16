# Monyaro Testing Checklist

## Frontend MVP

- [ ] Opens on 360px width without horizontal overflow.
- [ ] Bottom navigation is fixed and does not cover important content.
- [ ] Arabic RTL works on all screens.
- [ ] English LTR works on all screens.
- [ ] Add Money increases balance.
- [ ] Spend decreases balance.
- [ ] Undo reverts the last add/delete action.
- [ ] Private Mode hides all financial amounts.
- [ ] Solo Outing calculates spent amount live.
- [ ] History search and filters work.
- [ ] History category filter and custom date range work.
- [ ] Stats use CSS bars, not a heavy chart library.
- [ ] Data persists after closing and reopening the browser.
- [ ] Saving goals can be added and deleted.
- [ ] Category budgets can be added and deleted.
- [ ] Group outing flow calculates settlement and saves a transaction.
- [ ] AI screen falls back to local insights when backend AI is not configured.

## Backend Foundation

- [ ] Private endpoints return `401` when not logged in.
- [ ] No endpoint accepts `user_id` from frontend payloads.
- [ ] Create transaction validates amount, type, date, category, and note.
- [ ] Delete transaction is scoped by `id` and session `user_id`.
- [ ] Home summary does not return full history.
- [ ] POST endpoints require CSRF token.
- [ ] Google OAuth works after `.env` credentials are set.
- [ ] Groq AI works after `GROQ_API_KEY` is set and sends only summary data.
- [ ] Saving goals and category budget endpoints scope all rows by session user.
- [ ] Redis cache invalidates after transaction and settings updates.
- [ ] Internal errors are not exposed in production.

## PWA

- [ ] Manifest is discovered by the browser.
- [ ] Service worker registers successfully.
- [ ] Guest Mode remains usable offline after first load.
- [ ] Offline banner appears and disappears correctly.
- [ ] Install prompt can be accepted or dismissed.
- [ ] Offline queue stores pending actions in IndexedDB.
- [ ] Clear cache and offline queue works from Account.
