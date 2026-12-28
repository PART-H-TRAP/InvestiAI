# UI refresh and weather location search

## UI changes
- Replaced the default browser-style AI Report Studio step buttons with a responsive step navigator.
- Aligned every AI Write action to a consistent right-hand action column so the button position no longer changes with section-title length.
- Restyled report section rows, outputs, document filters, report presets, form controls, tables, cards, navigation, and responsive layouts.
- Added clearer spacing, typography, borders, focus states, and responsive layouts across the application.

## Weather location search
- Weather Lookup now provides a State / Union Territory selector followed by a city search.
- City search calls `GET /api/weather/locations?query=<city>&state=<state>`.
- The route authenticates the workspace user, queries Open-Meteo geocoding, and returns Indian city matches filtered to the selected state.
- Selecting a city uses the existing authenticated `/api/weather` route for historical observations or forecast data.
- Existing exact-coordinate lookup and case-linked location prefill remain available.
- Recent weather lookups continue to be stored in workspace settings.

## Validation
- TypeScript transpilation/syntax checks passed for `app/page.tsx`, `app/api/weather/route.ts`, and `app/api/weather/locations/route.ts`.
- A complete `npm install` and production build could not be run in the authoring environment because package-registry installation did not complete. Run `npm run typecheck` and `npm run build` after installing dependencies locally or in Vercel before treating the deployment as verified.
