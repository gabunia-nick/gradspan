# Working on Gradspan

## Repository scope

This directory (`application/`) is the application and Git repository root. Run
Git and npm commands here, rather than in its parent directory. Check
`git status --short` before editing and preserve unrelated local changes.

## Review artifacts

Keep all agent-generated material made for user review outside the repository.
Save design variants, mockups, screenshots, recordings, reports, and other
review files in `../work/`. Use a system temporary directory for disposable
scripts and test output. Never create, stage, or commit review artifacts here,
even in ignored directories.

Only include final assets that the application actually ships. Before committing,
check `git status --short` and `git diff --cached --name-only` for stray files.

## Application

Gradspan is a browser-based CSS gradient editor built with React 18, TypeScript,
Vite 5, and Sass. Users can add and remove linear or radial gradient layers,
edit their color stops, reorder layers and stops, and see a live canvas preview.
State currently lives in React context and a reducer; there is no backend or
persistence layer configured.

## Commands

Use npm and retain `package-lock.json` as the dependency lockfile.

- `npm ci`: install dependencies from the lockfile when needed.
- `npm run dev`: start the Vite development server.
- `npm run build`: run TypeScript checking and create a production build in `dist/`.
- `npm run lint`: run ESLint; warnings also fail this command.
- `npm test`: run the responsive business-rule tests with Node's built-in runner
  and TypeScript transformations (verified with Node 24).
- `npm run preview`: serve the existing production build locally.

Tests live in `tests/*.test.ts`. They cover breakpoint boundaries,
property cascading, structural edits, validation, undo/redo, and responsive CSS.
Browser interactions and iframe media queries also need browser verification.

## Source map

- `src/main.tsx`: React entry point with Strict Mode enabled.
- `src/App.tsx`: context provider and main editor layout.
- `src/types/gradient.ts`: gradient variants, radial shapes, and color-stop types.
- `src/contexts/GradientsContext/index.tsx`: shared state, IDs, and editing callbacks.
- `src/contexts/GradientsContext/context.ts`: typed context and consumer hook.
- `src/contexts/GradientsContext/reducer.ts`: breakpoint definitions, preview
  selection, responsive edit routing, and in-memory undo/redo history.
- `src/contexts/GradientsContext/compositionReducer.ts`: individual layer and stop
  operations, including type changes and sorting.
- `src/types/breakpoint.ts` and `src/utils/breakpoint.ts`: sparse overrides by stable
  entity ID, property cascading, ordering, and threshold validation.
- `src/utils/gradient.ts`: shared gradient serialization, media-query export, and
  the isolated iframe preview document.
- `src/utils/dismiss.ts`: outside clicks across the editor and preview iframe.
- `src/components/BreakpointControls/`: breakpoint tabs and settings overlays.
- `src/components/Header/`: Gradspan identity, undo/redo, and the Export CSS trigger.
- `src/components/CssExportDialog/` and `src/styles/export.scss`: native modal
  stylesheet preview, clipboard action, and manual-copy fallback.
- `src/components/LayerList/`: layer creation, removal, and ordering UI.
- `src/components/GradientFactory/`: dispatches to the editor for each gradient type.
- `src/components/GradientLinear/` and `GradientRadial/`: angle,
  radial shape, size presets, radii, and origin controls.
- `src/components/GradientAppearance/`: repeat mode, color space, and hue direction.
- `src/components/TransitionMidpoints/` and `src/utils/transitions.ts`: draggable
  per-transition color hints, CSS stop fixup, and mixed-unit hint serialization.
- `src/components/RadialSizeHandles/` and `src/utils/radial.ts`: draggable circle
  and ellipse radii, preset geometry, and unit-preserving resize calculations.
  `tests/advanced.test.ts` covers appearance export, radii, hints, and inheritance.
- `src/components/GradientListStopColors/` and `StopColor/`: color-stop controls.
- `src/components/SortableDragAndDrop/`: shared pointer and keyboard drag support.
- `src/components/DraggableInput/`: input control with drag interaction.
- `src/components/GradientCanvas/`: isolated preview iframe and canvas controls.
- `src/components/RadialPositionHandle/` and `src/utils/position.ts`: radial origin
  dragging, preview coordinate conversion, unit preservation, and keyboard movement.
  `tests/position.test.ts` covers conversion and movement rules.
- `src/styles/root.scss`: stylesheet entry point, importing local fonts and
  `src/styles/studio.scss` and `src/styles/breakpoints.scss` for Studio and the
  breakpoint controls, overlays, and iframe layout.
- `src/styles/abstract/`, `src/styles/assets/`, and `public/`: shared styles,
  font declarations, and static assets.

The editor opens with a sample composition. Changes and undo history live only
in memory. Do not introduce gradient saving, accounts, project titles, or draft
badges as part of the approved design.

## Implementation conventions

- Follow the surrounding formatting and component structure. Components generally
  live in PascalCase directories with an `index.tsx` entry point.
- Keep shared gradient state changes in the context/reducer. Preserve stable
  numeric IDs and immutable updates when adding editing or sorting behavior.
- Keep gradient types and their controls aligned with the CSS generated by
  `GradientCanvas`. Array order determines the CSS background layer order.
- Preserve CSS units in string-valued controls and the two-position tuple used
  by color stops.
- Use the existing `components/*`, `contexts/*`, and `types/*` import aliases.
  If changing aliases, update both `tsconfig.json` and `vite.config.ts`.
- Respect strict TypeScript settings and React Hooks rules. Prefer accurate
  types over adding `any`, suppression comments, or disabling lint rules.
- Preserve keyboard drag support and accessible names for icon-only buttons.
- Edit source files, not generated `dist/` output or installed `node_modules/`.
- Keep dependency and tooling changes scoped to the requested work.

## Verification

For code changes, run `npm run build`, `npm run lint`, and `npm test` from this directory.
Report any failures and distinguish existing issues from those introduced by
the change. For documentation-only edits, check the text, paths, and commands;
application builds are not required.

For editor behavior changes, also check the affected interactions in a browser:
adding/removing both gradient types, editing colors and stop positions, changing
linear angles or radial settings, and reordering layers and stops. Confirm that
the canvas reflects the changes and check keyboard interaction when modifying
drag behavior.


For breakpoint work, verify actual width and height media queries inside the iframe
at each threshold and the preceding pixel while keeping the application window fixed.
Zoom is a visual scale, not a viewport change. Canvas dimensions must remain
unchanged when settings open. Test overlay dismissal from the iframe too,
since its pointer events do not bubble to the application document. The iframe
uses the same generated stylesheet that Copy CSS exports.

Expanded mode keeps the iframe preview and a floating toolbar with breakpoint
tabs, draggable preview width and height fields, zoom and exit. Full-screen
dimensions and tab selection are temporary. Resizing updates media queries
without selecting another tab. Restore the editor viewport on exit. Keep
breakpoint creation, settings and resize handles in the main editor.

The viewport layout lives in `src/styles/workspace.scss`. Keep the sidebar
independently scrollable and the canvas visible at every sidebar scroll position.
The canvas frame must be allowed to shrink so Fit mode uses the available height.
Mobile keeps a compact preview above the scrollable inspector. Expanded mode
continues to cover the whole viewport.

`src/utils/useSidebarWheelScroll.ts` forwards vertical wheel gestures outside
the inspector to its scroll area. Attach listeners to the editor document and
the preview iframe document, since iframe wheel events do not bubble. Preserve
native sidebar/menu scrolling, horizontal gestures, browser zoom, and expanded mode.

Editor zoom is calculated in `src/utils/preview.ts` and tested in
`tests/preview.test.ts`. Composition sizing lives in `src/types/sizing.ts`,
`src/utils/sizing.ts`, and `src/components/CompositionSizing/`. It inherits through
breakpoints, supports undo, and is included in Copy CSS. `tests/sizing.test.ts`
covers layout, inheritance, validation, export, and authored relative lengths.
The proportional export uses a shared pseudo-element with container units and
CSS arithmetic to scale all layers together. Keep drag overlays aligned with
its design dimensions, scale, and offsets. Editor zoom must not change exported
CSS. Keep the canvas bottom free of helper labels and size readouts.

Width/height matching and finite viewport regions are in `src/utils/breakpoint.ts`.
Rules use AND conditions and sort by minimum width, then minimum height. Only
matching rules cascade. Resolve live state with `resolveGradientsAtSize` and
`resolveSizingAtSize`. ID-based helpers resolve at a rule's minimum dimensions.
CSS must include intersecting regions to preserve independent width/height
overrides. `tests/height-breakpoints.test.ts` covers boundaries, intersections,
tab selection, validation, history, and structural safeguards. Preview height is
editable in context and the iframe, and has its own bottom resize handle.

`src/components/ClearComposition/` implements the approved Clear all action beside
Layers, with an anchored confirmation and cross-iframe outside dismissal. The
`clear-composition` editor action removes every breakpoint's composition overrides
atomically and clears the selection. Preserve breakpoint definitions, sizing,
preview dimensions, stable IDs, and undo/redo. `tests/clear-composition.test.ts`
covers clearing all responsive views, history, and adding fresh layers.

The CSS export dialog uses native modal focus trapping. Keep editor shortcuts,
sidebar wheel forwarding, and underlying popover dismissal inactive while it is
open. Exporting must preserve the full responsive stylesheet and composition
sizing. Closing restores focus to the header trigger.
