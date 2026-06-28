# 🧹 Office Chores

A shared calendar app to manage chores around the office — an Outlook-style
month / week / day view of who's doing what, when.

## Features

- **Calendar views** — switch between Month, Week, and Day, just like Outlook.
- **Add / remove chores** — click any day (or "+ New chore") to add one; open a
  chore to edit or delete it.
- **Recurring chores** — daily, weekly (pick the weekdays), or monthly, with a
  configurable interval ("every 2 weeks") and an optional end date. Recurring
  chores auto-generate individual occurrences you can complete one at a time.
- **Assign to team members** — each person has a colour; chores are tinted by
  their assignee.
- **Manage the team** — add or remove team members from the 👥 Team panel.
- **Tick chores off** — click the ○ on any chore to mark it done; click again to
  un-do. Completion is tracked per occurrence.

No login required — it's built for a trusted office where anyone with the link
can view and edit.

## Tech

- **Frontend:** React + TypeScript (Vite), zero calendar dependencies.
- **Backend:** Express + TypeScript.
- **Storage:** SQLite (a single `chores.db` file — created automatically).

## Getting started

```bash
npm install          # one time
npm run dev          # start backend (:3001) + frontend (:5173) together
```

Then open <http://localhost:5173>.

### Production (single process)

```bash
npm run build        # builds the client into ./dist
npm start            # serves API + built client on http://localhost:3001
```

### Tests

```bash
npm test             # runs the recurrence-rule unit tests
```

## Configuration

| Env var      | Default            | Description                        |
| ------------ | ------------------ | ---------------------------------- |
| `PORT`       | `3001`             | Server port                        |
| `CHORES_DB`  | `./chores.db`      | Path to the SQLite database file   |

## Data model

- **members** — the people in the office.
- **chores** — the definition of a chore + its recurrence rule.
- **instances** — individual dated occurrences generated from a chore, each with
  its own `pending` / `done` / `skipped` status. Generated on demand for the date
  range the calendar is showing.
