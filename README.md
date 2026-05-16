# Monyaro

Premium mobile-first money tracker with dark fintech UI, Guest Mode, Solo Outing, Arabic/English support, and a PHP/MySQL backend foundation.

## Current Scope

- MVP frontend works without login using `localStorage`.
- Arabic/English language switching with RTL/LTR direction.
- Add Money, Spend, Undo, Private Mode, History filters, Stats, and Solo Outing.
- Intro onboarding, AI screen, saving goals, category budgets, and guest Group Outings.
- PWA manifest, service worker, install prompt, cache clear, and IndexedDB offline queue foundation.
- PHP REST API with sessions, CSRF helpers, validation, MySQL schema, CRUD foundations, Google OAuth wiring, Groq wiring, and Redis cache helpers.
- Google OAuth and Groq AI require real `.env` values before they can work.

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

## Build Frontend

```bash
cd frontend
npm run build
```

## Run Backend Locally

```bash
cd backend
composer install
php -S localhost:8000 -t .
```

If PHP and Composer are not installed globally, use the bundled portable commands created for this workspace:

```powershell
cd backend
.\composer-local.cmd install
.\start-backend.cmd
```

Create `backend/.env` from `backend/.env.example` with DB, Google OAuth, Groq, and Redis values.

```bash
copy backend\.env.example backend\.env
```

## MySQL

```bash
mysql -u root -p monyaro < backend/database/schema.sql
```

## Notes

- Guest data is stored under `monyaro_transactions` and `monyaro_settings`.
- Planning data is stored under `monyaro_saving_goals`, `monyaro_category_budgets`, `monyaro_group_outings`, and `monyaro_frequent_friends`.
- Offline sync queue uses IndexedDB database `monyaro_offline`.
- Vite proxies `/api/*` to `http://localhost:8000` during local development.
- Backend private endpoints use `$_SESSION['user_id']`; never trust a frontend `user_id`.
- POST endpoints require `X-CSRF-Token` from `api/auth/me.php`.
