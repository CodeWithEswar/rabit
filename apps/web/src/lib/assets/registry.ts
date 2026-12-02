import type {
  AssetAnimation,
  AssetCategory,
  AssetTheme,
  RabitAsset,
} from "./types"

export const rabitSpritePath = "/assets/rabit-artwork.svg"

export const assetCategories = {
  brand: "Brand identity",
  landing: "Landing illustrations",
  errors: "Error illustrations",
  empty: "Empty states",
  states: "System and utility",
} as const satisfies Record<AssetCategory, string>

function asset<const Category extends AssetCategory, const Id extends string>(
  category: Category,
  id: Id,
  width: number,
  height: number,
  title: string,
  alt: string,
  description = "",
  animation: AssetAnimation | null = null,
  theme: AssetTheme = "adaptive",
): RabitAsset<Category, Id> {
  return {
    id,
    category,
    path: `/assets/rabit/${category}/${id}.svg`,
    width,
    height,
    title,
    alt,
    description,
    animation,
    theme,
  }
}

function brand<const Id extends string>(
  id: Id,
  width: number,
  height: number,
  title: string,
  alt: string,
  theme?: AssetTheme,
) {
  return asset("brand", id, width, height, title, alt, "", null, theme)
}

function landing<const Id extends string>(
  id: Id,
  title: string,
  alt: string,
  animation: AssetAnimation | null = null,
) {
  const [width, height] = id === "hero-rabit" ? [800, 600] : [480, 360]
  return asset("landing", id, width, height, title, alt, "", animation)
}

function error<const Id extends string>(
  id: Id,
  title: string,
  alt: string,
  description: string,
) {
  return asset("errors", id, 400, 400, title, alt, description)
}

function empty<const Id extends string>(
  id: Id,
  title: string,
  alt: string,
  description: string,
) {
  return asset("empty", id, 240, 240, title, alt, description)
}

function state<const Id extends string>(
  id: Id,
  title: string,
  alt: string,
  description: string,
  animation: AssetAnimation | null = null,
) {
  return asset("states", id, 240, 240, title, alt, description, animation)
}

export const rabitAssets = [
  brand("logo", 64, 64, "Rabit logo", "Rabit rabbit head"),
  brand(
    "logo-light",
    64,
    64,
    "Logo on light",
    "Dark Rabit rabbit head",
    "light",
  ),
  brand("logo-dark", 64, 64, "Logo on dark", "Light Rabit rabbit head", "dark"),
  brand("wordmark", 188, 54, "Rabit wordmark", "The Rabit wordmark"),
  brand(
    "brand-lockup",
    250,
    72,
    "Brand lockup",
    "Rabit rabbit head and wordmark",
  ),
  brand(
    "brand-lockup-light",
    250,
    72,
    "Lockup on light",
    "Dark Rabit rabbit head and wordmark",
    "light",
  ),
  brand(
    "brand-lockup-dark",
    250,
    72,
    "Lockup on dark",
    "Light Rabit rabbit head and wordmark",
    "dark",
  ),
  brand(
    "app-icon",
    128,
    128,
    "App icon",
    "White Rabit rabbit head in a zinc square",
    "fixed",
  ),
  brand("favicon", 64, 64, "Favicon", "Simplified Rabit rabbit head"),
  brand(
    "monochrome-mark",
    64,
    64,
    "Monochrome mark",
    "Single-ink Rabit rabbit head",
  ),
  brand(
    "social-mark",
    128,
    128,
    "Social mark",
    "Rabit rabbit head in a circular medallion",
    "fixed",
  ),

  landing(
    "hero-rabit",
    "Landing hero",
    "Rabit wearing headphones and coding on a laptop beside stacked books",
  ),
  landing(
    "get-started",
    "Get started",
    "Rabit leaping through a circular portal",
  ),
  landing(
    "documentation",
    "Documentation",
    "Rabit reading an open book beside a stack of books",
  ),
  landing(
    "welcome",
    "Welcome",
    "Rabit waving with a small backpack",
    "welcome",
  ),
  landing(
    "brand-landscape",
    "Brand landscape",
    "Rabit silhouetted against a moonlit mountain landscape",
  ),

  error(
    "400",
    "Bad request",
    "Rabit inspecting a document marked with a cross",
    "Something doesn't look right.",
  ),
  error(
    "401",
    "Sign-in required",
    "Rabit looking up at a secured sign-in gate",
    "Sign in to enter the burrow.",
  ),
  error(
    "403",
    "Access denied",
    "Rabit beside a closed door with a padlock",
    "This burrow is private.",
  ),
  error(
    "404",
    "Page not found",
    "Puzzled Rabit beside a direction sign and question mark",
    "This rabbit hole leads nowhere.",
  ),
  error(
    "429",
    "Too many requests",
    "Rabit asleep with an hourglass nearby",
    "Too many hops. Try again shortly.",
  ),
  error(
    "500",
    "Something went wrong",
    "Rabit holding a wrench beside a malfunctioning server",
    "Something broke in the burrow.",
  ),
  error(
    "503",
    "Service unavailable",
    "Rabit in a hard hat beside a striped barricade",
    "We're upgrading the burrow.",
  ),
  error(
    "offline",
    "You're offline",
    "Rabit next to a disconnected cable and crossed-out network symbol",
    "Lost connection to the burrow.",
  ),

  empty(
    "no-search-results",
    "No search results",
    "Rabit holding a magnifying glass",
    "Nothing found down this rabbit hole.",
  ),
  empty(
    "no-bookmarks",
    "No bookmarks",
    "Rabit holding a ribbon-shaped bookmark",
    "Save something worth revisiting.",
  ),
  empty(
    "no-discussions",
    "No discussions",
    "Rabit looking toward an empty speech bubble",
    "Start the conversation.",
  ),
  empty(
    "no-notifications",
    "No notifications",
    "Rabit resting beside a bell",
    "All quiet in the burrow.",
  ),
  empty(
    "no-notes",
    "No notes",
    "Rabit holding a pencil behind a notebook",
    "Capture your first idea.",
  ),
  empty(
    "no-progress",
    "No progress",
    "Rabit at the start of a winding path to a flag",
    "Every journey begins with a hop.",
  ),
  empty(
    "no-achievements",
    "No achievements",
    "Rabit beside a trophy on its pedestal",
    "Your first milestone awaits.",
  ),
  empty(
    "nothing-here",
    "Nothing here yet",
    "Rabit examining an open cardboard box",
    "Nothing to show here.",
  ),
  empty(
    "generic-empty",
    "Nothing here yet",
    "Rabit resting beside a small speech bubble",
    "Nothing to show here.",
  ),

  state(
    "loading",
    "Loading",
    "Rabit hopping forward with motion lines",
    "Hopping…",
    "hop",
  ),
  state(
    "success",
    "Success",
    "Rabit holding a circular checkmark",
    "All set!",
    "entrance",
  ),
  state(
    "failed",
    "Failed",
    "Rabit beside a warning triangle",
    "Something went wrong.",
  ),
  state(
    "coming-soon",
    "Coming soon",
    "Rabit peeking out of a burrow",
    "A new feature is on the way.",
    "peek",
  ),
  state(
    "under-development",
    "Under development",
    "Rabit in a hard hat typing on a laptop",
    "Still in the works.",
  ),
  state("login", "Sign in", "Rabit holding a key", "Access your burrow."),
  state(
    "logout",
    "Signed out",
    "Rabit waving goodbye with a backpack",
    "See you again!",
  ),
  state(
    "session-expired",
    "Session expired",
    "Rabit holding a clock",
    "Your session has ended.",
  ),
  state(
    "email-verification",
    "Email verification",
    "Rabit carrying a sealed envelope",
    "Verify your email to continue.",
  ),
  state(
    "upload",
    "Upload",
    "Rabit beside an open container marked with an upward arrow",
    "Add your file.",
  ),
  state(
    "download",
    "Download",
    "Rabit beside a container marked with a downward arrow",
    "Get your file.",
  ),
  state(
    "celebrate",
    "Celebrate",
    "Rabit throwing its paws up amid a few pieces of confetti",
    "You did it!",
    "celebrate",
  ),
  state(
    "maintenance",
    "Maintenance",
    "Rabit in a hard hat adjusting a laptop with a screwdriver",
    "We're making things better.",
  ),
  state(
    "no-internet",
    "No internet",
    "Disconnected Wi-Fi symbol with a small pair of rabbit ears",
    "Check your connection.",
  ),
] as const satisfies readonly RabitAsset[]

export type RegisteredAsset = (typeof rabitAssets)[number]
export type AssetName = RegisteredAsset["id"]
export type AssetNameIn<Category extends AssetCategory> = Extract<
  RegisteredAsset,
  { readonly category: Category }
>["id"]

const assetsById = new Map<AssetName, RegisteredAsset>(
  rabitAssets.map((entry) => [entry.id, entry]),
)

export function getRabitAsset(id: AssetName): RegisteredAsset {
  const entry = assetsById.get(id)
  if (!entry) throw new Error(`Unknown Rabit asset "${id}"`)
  return entry
}

export const particleAssets = [
  getRabitAsset("wordmark").path,
  getRabitAsset("logo").path,
] as const
