# Goals Implementation Details

## Purpose

This document describes the current backend implementation for first-class goals in LifePulse.

It is intentionally narrower than the product vision docs. The goal here is to explain:

- what is now implemented
- how the goal data is stored
- how progress is computed
- what parts are still backend-only foundations and not yet surfaced in the UI

## Current Status

Implemented now:

- a dedicated `goals` table in Convex
- a dedicated `goalMilestones` table in Convex
- goal CRUD functions
- automatic milestone creation on goal creation
- progress computation helpers for target, consistency, and journey goals
- automatic goal progress refresh when linked module entries are updated

Not yet implemented:

- onboarding goal capture UI
- dashboard goal cards
- goal detail screens
- achieved-goal trophy case UI
- pause/resume/transition UX
- milestone celebration UI

This means the backend is now ready for the goal-oriented product shift, but the goal experience is not yet fully visible in the app.

## Source Files

The main goal-related implementation lives in:

- `convex/schema.ts`
- `convex/goals.ts`
- `convex/helpers/goalProgress.ts`
- `convex/helpers/appMapping.ts`
- `convex/helpers/validators.ts`
- `convex/entries.ts`
- `src/types/index.ts`

## Data Model

### `goals`

The `goals` table stores the user’s high-level intent.

Current fields:

- `userId`
- `title`
- `lifeArea`
- `icon`
- `type`
- `targetMetric`
- `targetValue`
- `startingValue`
- `consistencyMetric`
- `consistencyTarget`
- `deadline`
- `priority`
- `status`
- `moduleId`
- `context`
- `commitmentLevel`
- `progressPercent`
- `createdAt`
- `achievedAt`
- `updatedAt`

Indexes:

- `by_user`
- `by_user_status`
- `by_user_priority`

### `goalMilestones`

The `goalMilestones` table stores checkpoints associated with each goal.

Current fields:

- `goalId`
- `userId`
- `title`
- `targetValue`
- `achieved`
- `achievedAt`
- `sortOrder`

Index:

- `by_goal`

## Goal Types

### Target goals

These represent a measurable end state, such as:

- lose weight
- save money
- solve a target number of problems

Current implementation expects:

- `moduleId` to link the goal to a module
- `targetMetric` to point at a field id in that module
- `startingValue` and `targetValue` to define the total distance

Progress formula:

- read the most recent numeric value for `targetMetric`
- compute distance traveled from `startingValue`
- divide by total distance to `targetValue`
- clamp to `0..100`

### Consistency goals

These represent rhythm and regularity, such as:

- study 10 hours per week
- pray daily
- work out 5 times per week

Current implementation expects:

- `moduleId`
- `consistencyMetric` to point at a field id
- `consistencyTarget`

Progress formula:

- look at the last 4 calendar weeks
- sum the chosen field within each week
- average the weekly totals
- compare against `consistencyTarget`
- clamp to `0..100`

### Journey goals

These represent open-ended growth, such as:

- become a better engineer
- improve mental health
- walk with God

Current implementation uses the linked module’s weekly score as the progress signal.

The qualitative label is:

- `Strong momentum`
- `Growing steadily`
- `Needs attention`

## Progress Refresh Behavior

### On goal creation

When a goal is created:

1. the goal record is inserted
2. default milestones are generated
3. the goal’s progress is computed immediately

### On goal update

When a goal is updated:

1. the goal fields are patched
2. linked module ownership is revalidated
3. progress is recomputed

### On entry update

When the user logs into a linked module:

1. the entry is inserted or patched
2. `refreshGoalProgressForModule(...)` runs
3. all linked non-abandoned goals for that module are recomputed

This means goal progress now tracks the execution layer instead of being a dead static number.

## Milestone Generation

The current milestone generation is deterministic and lightweight.

### Target goals

Generated milestones:

- 25% there
- Halfway there
- Home stretch
- Goal reached

### Consistency goals

Generated milestones:

- First full week on target
- 4 weeks in a row
- 12 consistent weeks
- 26-week identity shift

### Journey goals

Generated milestones:

- 30-day check-in
- 90-day check-in
- 180-day check-in

These are backend defaults, not final product copy.

## Public Convex API

The current public goal API lives in `convex/goals.ts`.

### Queries

- `goals.listForCurrentUser`
- `goals.listMilestonesForGoal`

### Mutations

- `goals.createGoal`
- `goals.updateGoal`
- `goals.reorderGoals`

## Important Design Choices

### 1. Goals are first-class, not embedded into modules

Modules still exist and remain the measurement layer, but goals now have their own storage and lifecycle.

### 2. Progress is computed from module execution when possible

The goal system is not just storing abstract targets. It is already tied to real entry data through linked modules and field ids.

### 3. Milestones are deterministic for now

This keeps goal creation safe and testable before we add AI-generated milestone copy or transitions.

## Current Gaps

These are the most important next gaps to close:

- add goal creation and review UI
- expose goal progress and milestones on the dashboard
- support custom milestone editing
- update milestone achievement status automatically
- add goal archive and achievement flow
- connect onboarding output directly into `goals.createGoal`

## Recommended Next Step

The best next product step is not more backend work. It is a visible goal surface:

- dashboard goal cards
- a goal detail screen
- a simple “set your first goal” flow for live and local mode

The backend is ready enough to support that.
