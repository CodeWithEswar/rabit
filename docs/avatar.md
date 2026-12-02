# Rabit Geometric Avatar Engine

Rabit generates a deterministic monochrome geometric SVG avatar for each authenticated account directly from an immutable seed stored on the user's profile. No Google profile pictures, external avatar APIs, or uploaded image buckets are used.

## Architecture

1. **Identity Seed Derivation** (`apps/web/src/features/identity/avatar.service.ts`)
   - Server-only HMAC-SHA-256 over the immutable Supabase Auth user UUID:
     `HMAC_SHA256(secret, "rabit:avatar:v1:" + userId.toLowerCase())`
   - Configured via `RABIT_AVATAR_SECRET` (or `AVATAR_SECRET`) with at least 256 bits of entropy (`>= 32` characters). Never falls back to predictable secrets in production.
2. **Deterministic Geometry Engine** (`packages/avatar`)
   - Zero React, Supabase, or filesystem dependencies.
   - Six geometric families (`pixel-matrix`, `modular-blocks`, `orbit`, `mosaic`, `circuit`, `glyph`) across four symmetry modes (`horizontal`, `vertical`, `rotational`, `quadrant`), strictly padded inside `viewBox="0 0 80 80"` (`AVATAR_SAFE_INSET = 12`) so circular crops never clip corners.
   - Quality gate ensures bounded complexity (`3..36` SVG nodes) and balanced density (`0.16..0.74`), with up to 8 deterministic retries and a deterministic fallback pattern.
   - Bounded LRU cache (`512` entries) keyed by `version:seed:family:palette`.
3. **Theme Integration**
   - Inline `<Avatar>` renders pure SVG nodes referencing CSS variables (`--avatar-background`, `--avatar-foreground`, `--avatar-muted`), inheriting Light, Dark, System, and custom Theme Studio palettes instantaneously without regenerating seeds or triggering layout shifts.
   - Standalone downloads (`rabit-avatar.svg`) and `/api/avatar/[id]` resolve concrete contrast-verified hex palettes (`WCAG >= 4.5:1`) with monochrome fallbacks.
4. **Database & Permissions** (`supabase/migrations/20261130021000_profile_avatars.sql`)
   - Extends `public.profiles` with `avatar_seed text`, `avatar_version smallint`, `avatar_created_at timestamptz`, and opaque `avatar_public_id uuid default gen_random_uuid()`.
   - Column-level `UPDATE` is revoked on all avatar columns for `anon` and `authenticated`; `private.protect_profile_avatar_fields()` further guarantees initialized seeds/versions remain immutable once written.
   - `avatar_version = 1` (`AVATAR_GENERATOR_VERSION`) preserves existing identities across key rotations and future generator versions.
5. **Delivery & Caching**
   - Inline SVG rendering requires zero extra network requests once `profile` is loaded.
   - `GET /api/avatar/[id]` resolves only owner-authenticated requests matching `avatar_public_id` (enforcing MFA AAL2 when enrolled), serves strict CSP (`default-src 'none'; style-src 'none'; sandbox`), `X-Content-Type-Options: nosniff`, `ETag`, and `Cache-Control: private, max-age=3600` (`Vary: Cookie`).

## Secret Rotation & Backfill

- Rotating `RABIT_AVATAR_SECRET` only affects newly initialized accounts; previously persisted `avatar_seed` values remain untouched.
- Existing accounts created before Phase 11 are backfilled lazily inside `ensureUserAvatarInitialized` on sign-in/session resolution or via the bounded idempotent `backfillMissingProfileAvatars(batchSize)` helper.

## Verification

- Unit, determinism, bounds, contrast, and SVG sanitization tests: `apps/web/tests/avatar.test.ts`
- Database immutability and RLS isolation tests: `supabase/tests/identity_rls.sql`
- End-to-end layout and overflow verification: `tests/e2e/identity.spec.ts`
