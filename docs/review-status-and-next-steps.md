# Review Status And Next Steps

## What Is Implemented In Code Right Now

### Coach

- deterministic coach snapshot on the client
- live Convex snapshot cache for today’s daily pulse
- server action for generating a daily pulse
- OpenAI-compatible LLM rewrite path
- run logging and deterministic fallback

### Goals

- `goals` table
- `goalMilestones` table
- goal CRUD
- progress recomputation for linked goals
- automatic milestone creation

### App integration

- live provider subscribes to cached daily pulse
- live provider triggers generation if missing
- local provider stays deterministic
- dashboard coach card can consume either source transparently

## What Is Still Not Implemented

### Goal UX

- goal onboarding
- goal cards on dashboard
- goal detail screens
- archive / trophy case
- transition UI

### Coach UX

- dedicated weekly retro generator
- intervention surfaces
- notification copy generation
- visible manual refresh
- coach feedback

### AI planning

- onboarding plan generation from life areas
- goal-to-module AI planning
- goal-aware transitions

## What To Review First

If reviewing from most important to least important, start here:

1. `convex/coachNode.ts`
2. `convex/coach.ts`
3. `convex/goals.ts`
4. `convex/helpers/goalProgress.ts`
5. `src/contexts/LiveAppProvider.tsx`

These files define the real behavior that shifts LifePulse toward a goal-driven AI coach architecture.

## Key Product Assumptions In The Current Implementation

### 1. The model should rewrite, not decide

The LLM only changes copy.

### 2. Daily pulse is the first live AI surface

This is the narrowest useful slice and the safest place to validate the architecture.

### 3. Goals are backend-first right now

The app is not yet goal-led in the UI, but the backend is now ready for it.

### 4. Deterministic fallback is mandatory

The app should never feel blank because AI is unavailable.

## Recommended Next Build Sequence

1. Add goal cards to the dashboard using `goals.listForCurrentUser`
2. Build a goal detail screen with milestone display
3. Add a weekly retro generation action and cache
4. Rebuild onboarding around goals and deterministic planning
5. Add goal-aware notifications and interventions

## Design Risks To Watch

### Goal metric mapping risk

Target and consistency goals currently depend on linking the goal to a module field id.

That is correct architecturally, but the eventual UI needs to make that mapping feel obvious rather than technical.

### Timezone risk

The shared scoring path was updated to accept an explicit date key, which is important for server generation.

That was necessary so the backend coach does not drift from the client around day boundaries.

### Prompt drift risk

Prompt versioning and run logs are now stored, but there are no evals yet.

As weekly retro and interventions are added, prompt evaluation should become a real part of the workflow.

## Bottom Line

The codebase now has the backend spine for:

- first-class goals
- cached coach outputs
- safe live LLM augmentation

The next milestone is making those systems visible enough in the UI that users actually feel the product shift.
