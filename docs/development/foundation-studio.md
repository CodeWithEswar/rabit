# Foundation Studio

Run Rabit in development and open Foundation Studio in the Design System sidebar at `/design-system/playgrounds/foundation`. The studio uses the same Solid Bevel controls, font registry, theme runtime, SVGs, and notifications as the rest of Rabit. Author playground guides as trusted MDX in `apps/web/content/playgrounds`.

| Preview                 | What to try                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| Surfaces                | Change the theme, geometry, density, and button state. Copy the live settings to the clipboard.              |
| Forms and workflows     | Submit an empty title, add a conditional notes step, and save a review on this device.                       |
| Data tables             | Change categories and page sizes, sort, resize or pin columns, select rows, and export the displayed result. |
| Collections             | Filter registered SVGs and switch between list and grid views.                                               |
| File management         | Drop a valid text file or a disallowed type. Read the selected file as text or download the original.        |
| Overlays and feedback   | Open nested dialogs, dismiss a sheet, and try a typed reset.                                                 |
| Storage and preferences | Change a preference in another tab and see the synchronized value.                                           |

Use the Source tab to copy the matching component usage. On narrow screens the category selector and Properties sheet replace the desktop side panels. Preview presets set the viewport of a real same-origin frame. Wide presets scale the live frame to the available canvas. Changing the preview theme, font, viewport, or density preserves the current preview component state.

## Shared services

`@rabit/foundation/contracts` defines validation, typed errors, capabilities, event envelopes, and boundaries for rate limiting and file storage. Authorization must be applied by a trusted server with the actual actor and resource context.

`@rabit/foundation/api` provides typed Fetch transport with validation, cancellation, deadlines, request IDs, and opt-in retries for reads. Pass the query signal through to the client. Keep cache policy with the resource.

```ts
import { createApiClient } from "@rabit/foundation/api"
import { z } from "zod"

const api = createApiClient(origin)
const result = await api({
  path: "/dev/foundation/assets",
  query: { page: 1, limit: 12 },
  schema: z.object({ count: z.number(), assets: z.array(z.unknown()) }),
  signal,
})
```

`@rabit/foundation/storage` provides local, session, and memory storage plus validated versioned snapshots. Browser storage reports when a write falls back to memory. Local preferences receive cross-tab updates through storage events. Concurrent edits use the browser’s last committed value. Use the IndexedDB transaction helper for local binary records.

## Interaction patterns

Import `@rabit/foundation/styles.css` from the route or feature layout that renders the shared interaction components. It uses the same Rabit theme tokens as `@rabit/ui`.

- `useRabitForm` binds Zod to React Hook Form. `BoundField` carries relationships between a field, its label, description, and errors. `useFormSubmission` prevents overlapping submissions and maps trusted field errors. Draft autosave requires an explicit projection of permitted values.
- `advanceWorkflow` evaluates visible steps separately from the UI. It guards validation and supports skipping a step declared optional.
- `DataTable` accepts client datasets or controlled server paging, sorting, and filters. Export columns are explicitly mapped by the caller. Export covers the current result or selected rows, with spreadsheet formula protection.
- `useConfirmation` reuses Rabit’s alert dialog and resolves a cancelled or unmounted confirmation safely. `notify` uses the existing Sonner host and updates messages by stable ID.
- `commandRegistry` checks for shortcut collisions in overlapping scopes. The palette uses the existing command dialog and suppresses normal shortcuts while editing fields.
- `FilePicker` checks count, extension, size, and optional type or signature. `fileText` supports cancellation and reports actual read progress. Local previews render text as text.
- `useOnlineStatus` monitors browser connectivity. The application uses it for offline and reconnect notices. Resource requests still handle their own failures because browser connectivity cannot establish service availability.

Inspect artwork and more specialized interactions through the existing asset, motion, content, and recovery playgrounds. The studio preview and catalog routes are restricted to development.
