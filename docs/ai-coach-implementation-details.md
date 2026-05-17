# AI Coach Implementation Details

## Purpose

This document explains the current coach architecture as it exists in code after the first live Convex + LLM integration pass.

The key design rule is still:

- deterministic signals decide what matters
- the LLM rewrites the coaching copy
- the app preserves control of structure and actions

## Current Status

Implemented now:

- deterministic coach snapshot generation already used by the app
- live Convex query for cached daily pulse snapshots
- live Convex action to generate a daily pulse snapshot
- LLM rewrite path with deterministic fallback
- cached snapshot persistence in Convex
- run logging for observability
- live provider integration that prefers server snapshots and falls back locally

Not yet implemented:

- weekly retro as its own generation pipeline
- intervention generation
- transition coaching
- coach feedback capture
- scheduled daily generation
- notification copy generation from the same backend layer

## Source Files

The current implementation is spread across:

- `src/coaching/contracts.ts`
- `src/coaching/contextBuilder.ts`
- `src/coaching/dailyPulse.ts`
- `src/lib/scoring.ts`
- `convex/coach.ts`
- `convex/coachNode.ts`
- `convex/schema.ts`
- `convex/helpers/appMapping.ts`
- `src/contexts/LiveAppProvider.tsx`
- `src/contexts/LocalAppProvider.tsx`

## Architecture

### Layer 1: deterministic coach engine

The app already had a deterministic coach engine built from:

- dashboard scoring
- incomplete required fields
- goal breakdown weakness
- streak pressure
- module weights

That logic lives in:

- `src/coaching/contextBuilder.ts`
- `src/coaching/dailyPulse.ts`

This layer produces a typed `CoachSnapshot`:

- `headline`
- `summary`
- `focusItems`
- `weeklyInsight`

### Layer 2: live Convex context assembly

The live backend now assembles a server-side context in:

- `convex/coach.ts`

`getDailyPulseContext` collects:

- current user
- modules
- entries
- active goals
- deterministic coach snapshot
- light dashboard summaries
- any existing snapshot already cached for the requested day

This gives the action a compact, structured context instead of raw database rows.

### Layer 3: LLM copy augmentation

The Node action in:

- `convex/coachNode.ts`

does the following:

1. loads the daily pulse context
2. reuses the deterministic coach snapshot as the base
3. builds a prompt payload with:
   - user summary
   - active goals
   - module pressure summary
   - deterministic coach output
4. sends that payload to an OpenAI-compatible chat completion endpoint
5. validates the returned JSON
6. merges the returned copy into the deterministic structure

Important:

The model does not choose new actions, module ids, or focus item ordering.

It only rewrites:

- `headline`
- `summary`
- `focus item title`
- `focus item reason`
- `focus item actionLabel`
- `weekly insight title`
- `weekly insight summary`

This is the main safety choice in the current implementation.

### Layer 4: cached snapshot persistence

The final coach result is persisted in:

- `coachSnapshots`
- `coachRuns`

This means the app does not have to regenerate the pulse on every screen open.

## Snapshot Storage

### `coachSnapshots`

This is the app-facing cache.

Stored fields:

- `userId`
- `kind`
- `date`
- `source`
- `headline`
- `summary`
- `focusItems`
- `weeklyInsight`
- `contextVersion`
- `model`
- `inputHash`
- `generatedAt`

### `coachRuns`

This is the operational log.

Stored fields:

- `userId`
- `kind`
- `date`
- `status`
- `source`
- `contextVersion`
- `model`
- `inputHash`
- `requestId`
- `promptVersion`
- `latencyMs`
- `tokensInput`
- `tokensOutput`
- `errorMessage`
- `snapshotId`
- `startedAt`
- `completedAt`

This gives us a clean separation:

- `coachSnapshots` is for product reads
- `coachRuns` is for debugging and analytics

## Live App Behavior

### Local mode

`LocalAppProvider` still uses the deterministic coach only.

That is intentional.

The local mode remains:

- offline-safe
- zero-config
- deterministic

### Live mode

`LiveAppProvider` now:

1. subscribes to `coach.getLatestDailyPulse` for today
2. if a snapshot exists, it uses that
3. if a snapshot does not exist, it triggers `coachNode.generateDailyPulse`
4. if live generation is unavailable or still missing, it falls back to the deterministic snapshot

This is the current UX contract:

- live mode prefers server-generated coach output
- fallback is never empty

## Deterministic vs LLM Sources

There are two valid sources:

- `deterministic`
- `llm_augmented`

### `deterministic`

Used when:

- no model configuration is present
- the LLM call fails
- the app still needs a usable coach output

### `llm_augmented`

Used when:

- the LLM call succeeds
- the returned JSON validates
- the merged output is stored successfully

## Why the LLM Only Rewrites Copy

The earlier product direction was that the AI coach should feel central, not ornamental.

That does not mean the model should control business truth.

The current implementation deliberately keeps these decisions deterministic:

- which areas are most urgent
- which focus items appear
- which module each focus item points to
- what action type should fire
- what the base weekly insight tone should be

The LLM only improves the explanation layer.

This makes the coach:

- safer
- cheaper
- easier to test
- easier to reason about when something feels wrong

## Current Gaps

The backend is solid enough for review, but it is not yet the full AI coach vision.

Still missing:

- goal-aware notification generation
- a true weekly retro generation action
- stalling detection actions and stored interventions
- goal transition coaching
- coach memory and feedback loops
- a visible “refresh coach” UI affordance

## Recommended Next Step

The most valuable next step is:

- add a weekly retro generator that uses the same caching and run-log pattern

That will confirm the architecture scales beyond the morning pulse and make the coach feel more persistent across the week.
