# StudyMate — Your Academics. Organized.

Local-first academic planner built with **React Native + Expo (Expo Router) + TypeScript + SQLite**.
No backend, no account: everything is stored on the device and works offline.

## Run it (Expo Go)

```bash
cd studymate
npm install
npx expo start          # scan the QR code with Expo Go (Android) or the Camera app (iOS)
```

Useful scripts: `npm run typecheck`, `npm run android`, `npm run ios`.
Install packages with `npx expo install <pkg>` so versions match your Expo SDK.

> Notes for Expo Go: local notifications work; the in-app PDF viewer is inline on iOS, and opens the system
> viewer ("Open with…") on Android. Use a development build if you need richer native behaviour.

## Architecture

```
UI (app/ screens + src/components)
   ↓ calls
Application layer (src/services: validation, date maths, analytics, notifications, timer, backup)
   ↓ calls
Data access layer (src/repositories: parameterised SQL only)
   ↓
SQLite (expo-sqlite) · App file storage (expo-file-system) · Preferences (AsyncStorage)
```

| Folder | Purpose |
| --- | --- |
| `app/` | Expo Router routes: `onboarding/`, `(tabs)/`, `courses/`, `timetable/`, `assignments/`, `sessions/`, `notes/`, `materials/`, `examinations/`, `analytics/`, `settings/` |
| `src/database/` | `schema.ts` (tables), `migrations.ts` (PRAGMA user_version), `index.ts` (connection, transactions), `events.ts` (change notifications) |
| `src/repositories/` | One repository per aggregate (course, timetable, assignment, study, notes+materials, examination, user, notification) |
| `src/services/` | Business logic: course/timetable/assignment/study/exam/notes services, `analytics`, `notification`, `reminders`, `file`, `timer`, `backup`, `preferences` |
| `src/contexts/` | `AppContext` (prefs, profile, theme, data-change version) and `TimerContext` (focus timer) |
| `src/components/` | `common`, `cards`, `forms`, `charts` reusable UI |
| `src/hooks/` | `useData` (refreshes on focus and on any DB change), `useNow` |

### Database relationships
`courses 1─* timetable | assignments | study_sessions | notes | materials | examinations`,
`examinations 1─* revision_tasks`; `notifications` references assignments / examinations / timetable / study sessions
via `reference_type` + `reference_id`. Foreign keys are ON; deleting a course cascades to its records, and the
course service additionally cancels reminders and deletes managed files.

### Key design decisions
* **Overdue is derived** (`deriveStatus`) from deadline + completion — never stored.
* **Timer uses timestamps** (`timer.service.ts`): elapsed = banked time + (now − startedAt), persisted in AsyncStorage, so
  backgrounding or restarting the app cannot corrupt recorded durations. Phase ends also fire a local notification.
* **Only completed sessions** contribute to study statistics; actual and planned durations are stored separately.
* **Imported files are copied** to `Paths.document/materials`; the DB stores only the URI. Missing files are handled gracefully.
* **Backups**: Profile → Data Management exports/restores JSON and can erase all data.
* All SQL is parameterised; column names in restore are validated against an identifier whitelist.

## Feature checklist (SRS §2)
Onboarding (splash, welcome, features, personalisation, notification permission) · Dashboard · Courses & timetable
(daily/weekly, conflict warnings) · Assignments (filters, priority, attachments, overdue) · Study planner (sessions, calendar,
history, Pomodoro timer) · Notes (search, filter, bookmarks) · Materials (import, view) · Examinations (countdown, calendar,
revision checklist, progress) · Analytics (study, assignments, courses, exams) · Settings (profile, notifications, theme,
export/restore/delete, about).
