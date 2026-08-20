# Apex Stats

Apex Stats is a Formula 1 analytics dashboard built with React, TypeScript, and Vite.

It includes standings, race analytics, comparison views, prediction widgets, and an F1 news feed, with a fast frontend workflow powered by local service data.

## Features

- Multi-tab dashboard: Overview, Standings, Analytics, Results, Predictions, Calendar, News, Compare
- Season-aware filtering (currently focused on 2025 and 2026 datasets)
- Driver and team comparison UI
- Visual analytics using Recharts and Chart.js
- Rich media assets for drivers, teams, cars, and news cards
- Database SQL scripts and Supabase function scaffolding for backend evolution

## Tech Stack

- React 18
- TypeScript
- Vite 6
- Tailwind CSS 4
- Recharts + Chart.js
- Radix UI + MUI components
- Supabase CLI/tooling

## Requirements

- Node.js 20+
- npm 9+

## Quick Start

```bash
npm install
npm run dev
```
## Scripts

- `npm run dev` - start the local development server
- `npm run build` - create the production build in `dist/`
- `npm run preview` - serve the production build locally

## Deployment

The app is a static Vite single-page app. It does not require a Node server in production, so any static host with SPA rewrites will work.

### Render

The existing Render blueprint is kept in `render.yaml`.

- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Rewrite: `/* -> /index.html`

### Vercel

This repo now includes `vercel.json` for a direct Vercel import.

- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`
- SPA rewrite included in config

### Netlify

This repo now includes `netlify.toml` for Netlify deploys.

- Build command: `npm run build`
- Publish directory: `dist`
- SPA redirect included in config

If Render is unavailable, Vercel or Netlify can host the same build without code changes.

## Data Source (Current State)

The current UI is powered by local/mock services while backend integration continues:

- `src/app/services/api.ts`
- `src/app/services/driverStatsApi.ts`

This keeps iteration fast and deterministic during UI and feature development.

## Project Layout

```text
src/
  app/
    App.tsx
    components/
    contexts/
    data/
    services/
    utils/
public/
  Cars/
  Countries/
  Driver Images/
  Drivers 2025/
  Team Images/
  News/
database/
  f1_schema.sql
  f1_views.sql
  f1_procedures.sql
  f1_triggers.sql
  f1_2025_season_data.sql
supabase/
  functions/server/
```












