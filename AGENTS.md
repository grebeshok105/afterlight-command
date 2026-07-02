# Afterlight Command

Zo Site: Vite + React 19 + TS + Tailwind 4 + Zustand + Recharts.
City blackout operations center for dispatchers.

## Source of truth
- `src/GLM 5.2/types.ts` — domain types
- `src/GLM 5.2/lib/calculations.ts` — ALL computation logic
- `src/GLM 5.2/lib/constants.ts` — weights, labels, color maps, sort orders
- `src/GLM 5.2/store/useStore.ts` — Zustand store: state + 25+ actions + scenario engine
- `src/GLM 5.2/data/mock.ts` — mock city data (8 districts, 18 incidents, 12 crews, 10 shelters)
- `src/GLM 5.2/app.tsx` — router (9 routes) + Shell + Toaster + AllDialogs

## Screens (9)
Overview, MapView, Incidents, Crews, Shelters, Logistics, Inbox, Analytics, Simulator

## Conventions
- All files under `src/GLM 5.2/`
- Emergency accent colors via custom Tailwind utilities (text-green/amber/red/cyan, bg-*-soft)
- Crisis score weights: power 35%, hospital 25%, water 15%, shelter 15%, risk 10%
- All UI text in English (operational command center convention)
