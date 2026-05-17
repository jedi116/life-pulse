# Goal-Oriented Implementation Plan

## Purpose

This plan translates the goal-oriented product vision into a practical implementation roadmap for the current LifePulse codebase.

This roadmap should be read together with [AI Coach Centered Roadmap](./ai-coach-centered-roadmap.md), which goes deeper on how the coaching layer should become the main product surface rather than a side feature.

The target outcome is not just “add goals.” The target outcome is:

- goals become the primary user intent
- modules become the execution layer for those goals
- onboarding creates a personalized plan instead of a generic starter state
- the dashboard, AI coach, reminders, and retrospectives all become goal-aware

## Recommended Delivery Strategy

The safest way to build this is in layers:

1. establish a first-class goal model
2. build deterministic goal-to-module planning
3. rebuild onboarding around goals
4. introduce the coach shell into the core app loop
5. make Daily Pulse, Weekly Retro, and reminders coach-driven
6. add lifecycle features such as milestones, achievement, and next-goal flows

The key implementation principle:

Do not make “AI plan generation” the blocking dependency for the entire feature. Start with a deterministic planning engine and use AI for wording, interpretation, summaries, and coaching tone. That keeps onboarding fast, testable, and reliable.

## Current State

Today the app already has:

- a local-first state model
- optional live mode through Convex + Clerk
- seeded starter modules
- dynamic fields, goals, reminders, and module builder
- dashboard, log, trends, settings, import/export, and streak logic

What it does not yet have:

- first-class user goals
- goal progress and milestones
- a goal-aware onboarding flow
- personalized module generation based on intent
- AI goal context flowing through Daily Pulse and retrospectives
- a goal archive or goal transition lifecycle

## Big Architectural Shift

The product should move from:

- `user -> modules -> entries -> score`

to:

- `user -> goals -> coach -> modules -> entries -> signals -> coach`

That means:

- goals become the top-level intent layer
- the coach becomes the primary user-facing operating layer
- modules become the execution and measurement layer underneath each goal
- dashboard and coaching should talk in terms of goals first, modules second
- the Life Score should still exist, but should be framed as goal progress support rather than an abstract number

## Recommended Product Decisions Before Coding

These decisions should be locked first so implementation does not thrash.

### 1. Keep modules, but make them goal-driven

Do not replace modules. Reframe them.

- Goals are why the user cares
- Modules are how the user logs and measures progress

### 2. Start with dashboard goal cards before a full tab replacement

The spec proposes either:

- replacing the 4-tab layout with a 5-tab layout including `Goals`
- or surfacing goals above modules on the dashboard

Recommended rollout:

- Phase 1: put active goal cards above modules on the dashboard
- Phase 2: add a full `Goals` tab only if the detail layer becomes rich enough to justify dedicated navigation

This reduces navigation churn while validating the value of the goal layer.

### 3. Deterministic planning first, AI enhancement second

Plan generation during onboarding should start as:

- life-area preset
- goal type
- commitment level
- selected answers
  ->
- module template
- fields
- goals
- reminders
- module weight

Then AI can add:

- better wording
- daily focus summaries
- weekly retrospectives
- stalling analysis
- transition suggestions

### 4. Preserve backward compatibility for existing users

Existing users already have modules and entries. The new goal system should not force a destructive reset.

Recommended approach:

- new users get the new goal-oriented onboarding
- existing users see a “Set your first goals” upgrade flow
- legacy users can create goals that link to existing modules
- modules without goals remain supported during the transition

## Proposed Data Model Changes

## 1. Shared App Types

Add new shared types in [`src/types/index.ts`](/Users/yididiaseifubelay/Projects/life-pulse/src/types/index.ts):

- `LifeArea`
- `GoalType`
- `GoalStatus`
- `CommitmentLevel`
- `Goal`
- `GoalMilestone`
- `GoalProgressSnapshot`
- `OnboardingGoalAnswerSet`
- `PersonalizedPlan`
- `GeneratedModulePlan`

Also extend `PersistedAppState` to include:

- `goals`
- `goalMilestones`
- optionally `goalInsightsCache`

## 2. Local State Layer

Update [`src/contexts/appContextShared.ts`](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/appContextShared.ts) and both providers:

- [`src/contexts/LocalAppProvider.tsx`](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/LocalAppProvider.tsx)
- [`src/contexts/LiveAppProvider.tsx`](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/LiveAppProvider.tsx)

New responsibilities:

- create goals
- update goals
- reorder goals by priority
- link goals to modules
- compute goal progress
- mark goals achieved
- pause goals
- archive achieved goals
- generate milestones
- create or update modules from goal plans

Recommended new context methods:

- `createGoalsFromPlan(plan)`
- `updateGoal(goalId, updates)`
- `reorderGoals(goalIds)`
- `getActiveGoals()`
- `getGoalProgress(goalId)`
- `markGoalAchieved(goalId)`
- `pauseGoal(goalId)`
- `resumeGoal(goalId)`
- `getGoalMilestones(goalId)`
- `generatePlanFromOnboarding(input)`

## 3. Convex Schema

Add new tables to [`convex/schema.ts`](/Users/yididiaseifubelay/Projects/life-pulse/convex/schema.ts):

- `goals`
- `goalMilestones`

Also add:

- validators in `convex/helpers/validators.ts`
- goal queries and mutations in new files such as:
  - `convex/goals.ts`
  - `convex/goalMilestones.ts`
  - `convex/goalPlanning.ts`

Recommended indexes:

- by user
- by user and status
- by user and priority
- milestones by goal

## 4. Migration Strategy

Because the app already has users, modules, and entries:

- local mode should normalize old persisted state into the new shape with empty goal arrays
- live mode should allow users with no goals to continue functioning
- no existing module should require a linked goal immediately

Recommended migration policy:

- goal linkage is optional at first
- goal-oriented onboarding only applies to new users
- existing modules can be “adopted” into a goal later

## Planning Engine

## 1. Create a Goal Preset Registry

Add a new planning layer, likely in a new folder such as:

- `src/goals/`

Suggested files:

- `src/goals/lifeAreas.ts`
- `src/goals/onboardingPrompts.ts`
- `src/goals/goalPresets.ts`
- `src/goals/planGenerator.ts`
- `src/goals/progress.ts`
- `src/goals/milestones.ts`
- `src/goals/insights.ts`

Each preset should define:

- life area id
- onboarding question sequence
- answer options
- mapping logic
- default module name
- default fields
- default goals
- default reminders
- progress strategy
- milestone strategy

## 2. Use Deterministic Templates for First Delivery

Examples:

- fitness weight loss
- fitness strength
- interview prep
- prayer habit
- Bible study
- budget discipline
- sleep health

The plan generator should take:

- selected life area
- goal answers
- priority rank
- profile data

and output:

- a `Goal`
- a linked module draft
- default reminders
- priority-derived weight
- milestone definitions

## 3. Keep Goal Progress Separate from Module Score

This is important.

Module score answers:

- how well did I hit the configured behaviors for this period?

Goal progress answers:

- how far am I from the actual thing I’m trying to become or achieve?

The app needs both.

## Onboarding Rebuild Plan

## 1. Replace the Current Intro Slides With a Goal-Oriented Flow

The current onboarding screen in [`src/screens/auth/OnboardingScreen.tsx`](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/auth/OnboardingScreen.tsx) is a product-story carousel.

Recommended replacement:

- keep the polished visual tone
- replace the slide model with a stateful onboarding flow

Suggested new onboarding screens:

- `OnboardingWelcomeScreen`
- `LifeAreaSelectionScreen`
- `GoalSetupScreen`
- `GoalPriorityScreen`
- `QuickProfileScreen`
- `PlanGenerationScreen`
- `PlanReviewScreen`
- `FirstDailyPulseScreen`

This can live as:

- separate screens in the auth navigator
- or one orchestrated multi-step screen with internal state

Recommended approach:

- use separate screens only if deep navigation and resume behavior are important
- otherwise use one orchestrated flow container for speed of iteration

I recommend one orchestrated flow container first, then split later if needed.

## 2. Onboarding State

Create a dedicated onboarding draft model for:

- selected life areas
- per-area answers
- priority ordering
- quick profile inputs
- generated plan

This state should be separate from the full user or module builder context.

Suggested location:

- `src/contexts/GoalOnboardingContext.tsx`

## 3. Post-Onboarding Output

After the user approves the generated plan:

- create the user if needed
- create goals
- generate linked modules
- apply reminders
- store priority order
- mark onboarding complete
- route directly to first Daily Pulse

## 4. Do Not Ask for Too Much Too Early

Keep the first version within the promised 3-4 minute experience:

- 1-5 life areas
- 2-3 questions per area
- drag reorder or tap reorder
- 2-3 profile fields
- one plan review screen

Account creation should remain lightweight.

## Navigation Plan

Current tabs are:

- Dashboard
- Log
- Trends
- Settings

Recommended rollout:

### Phase 1 navigation

- keep current tabs
- add goal cards and entry points inside Dashboard
- add a `GoalDetail` screen in a new stack or existing dashboard stack

### Phase 2 navigation

If goal interactions become rich enough, introduce:

- `GoalsTab`

Potential updated types in [`src/types/navigation.ts`](/Users/yididiaseifubelay/Projects/life-pulse/src/types/navigation.ts):

- `GoalsStackParamList`
- `GoalDetail`
- `GoalArchive`
- `GoalTransition`

This avoids over-rotating on nav changes before the feature proves itself.

## Dashboard and Daily Loop Plan

## 1. Dashboard Changes

Update [`src/screens/dashboard/DashboardScreen.tsx`](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/dashboard/DashboardScreen.tsx) so the top of the screen becomes:

- greeting
- life score
- active goals section
- Daily Pulse card
- modules

Suggested dashboard additions:

- horizontal active goal cards
- progress summary per goal
- “at risk” state
- milestone-nearby state
- tap into goal detail

## 2. Daily Pulse

The spec assumes a Daily Pulse AI coach. The codebase currently does not yet have a real AI orchestration layer.

Recommended first version:

- build a rule-based Daily Pulse generator from:
  - top priority goals
  - current progress
  - incomplete required fields
  - reminders due
  - streak risk

Then later add AI summarization on top.

Suggested output model:

- top 3 focus items
- explanation
- urgency level
- linked quick actions

## 3. Weekly Retro

Do the same for weekly retrospectives:

- first build a deterministic insight engine
- then layer AI natural-language narration on top

The deterministic engine should identify:

- progress moved
- progress stalled
- missed targets
- strongest area
- weakest area
- next best focus recommendation

## Goal Detail and Lifecycle Plan

## 1. Goal Detail Screen

Create a dedicated goal detail screen showing:

- goal title
- progress percent
- current state vs target
- milestone list
- projected pace
- linked module
- trend preview
- AI or rules-based note

Recommended build order:

- target goals first
- consistency goals second
- journey goals third

Journey goals need a different UX because they do not map cleanly to a numeric progress bar.

## 2. Milestones

Build milestone generation as a pure utility layer first.

For target goals:

- 25%
- 50%
- 75%
- 100%

For consistency goals:

- first successful period
- sustained streak windows

Then add:

- milestone storage
- milestone achievement detection
- milestone celebration UI

## 3. Achievement and Transition

When a goal is marked achieved:

- show celebration
- archive goal
- preserve linked history
- offer next-step choices

Recommended next-step actions:

- maintain
- set a new target
- pause the area

Maintenance mode should not be a special one-off modal only. It should be supported as a planning branch that can regenerate goal + module settings.

## 4. Stalling Detection

Build a stall evaluator that checks:

- no progress movement over a configured period
- logging drop-off
- repeated misses on key goal-supporting behaviors

This should produce:

- a stall flag
- likely causes
- suggested next intervention

This can be used by:

- Weekly Retro
- Daily Pulse
- notifications

## AI and Coaching Plan

## 1. Introduce a Coaching Layer, Not AI Calls Everywhere

Do not scatter prompt logic across screens.

Create a coaching service layer, for example:

- `src/coaching/dailyPulse.ts`
- `src/coaching/weeklyRetro.ts`
- `src/coaching/goalInsights.ts`
- `src/coaching/notificationCopy.ts`

Inputs should be structured:

- active goals
- progress snapshots
- recent entries
- module scores
- stalled-goal flags
- milestone states

Outputs should be structured objects first, text second.

## 2. Build Rules-Based Fallbacks

Even after AI is added, keep deterministic fallbacks.

This gives:

- testability
- offline behavior
- graceful degradation
- lower operating cost

## 3. AI Adoption Sequence

Recommended AI sequence:

1. rewrite deterministic daily focus into better language
2. rewrite deterministic weekly retro into richer narrative
3. generate goal-aware notification copy
4. suggest adjustments and transitions
5. eventually generate personalized plan variants

Do not start with fully AI-generated module definitions. That should come later after the deterministic system is trustworthy.

## Notifications Plan

Current reminder scheduling is module-based through [`src/lib/notifications.ts`](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/notifications.ts).

To support goal-aware messaging:

- keep module reminders as the scheduling primitive
- add goal context into notification copy generation

Recommended steps:

1. build a reminder-copy composer that knows:
   - linked goal
   - progress
   - milestone proximity
   - streak state
2. keep the schedule itself simple at first
3. later add adaptive reminder logic

This avoids rewriting the scheduling system before the product logic is proven.

## Scoring and Progress Plan

## 1. Keep Life Score, But Reframe It

Do not remove the Life Score.

Instead:

- keep Life Score as an aggregate system-health measure
- show goal progress as the more emotionally meaningful layer

In other words:

- Life Score = how well your system is functioning
- Goal Progress = how close you are to the outcome you want

## 2. Add Goal Progress Utilities

Build a dedicated progress engine with separate functions for:

- target goal progress
- consistency goal progress
- journey goal health/status
- pace projection
- on-track / behind / ahead labels

## 3. Use Goal Priority to Influence Existing Weight Logic

The spec says priority ranking should drive module weight.

Recommended rule:

- generate base weights from priority
- allow user override afterward
- do not force exact weight math into a drag reorder only model forever

This keeps onboarding simple while preserving long-term flexibility.

## Local and Live Parity Plan

Because LifePulse runs in both local and live modes, every major feature must be planned in both layers.

## 1. Local Mode

Must support:

- full goal onboarding
- goal persistence
- goal progress
- milestone generation
- goal detail
- achievements

## 2. Live Mode

Must support:

- Convex storage for goals and milestones
- live plan creation
- live goal progress queries or shared client utilities
- safe compatibility with existing users who have no goals yet

## 3. Shared Logic

These should remain shared utilities rather than duplicated:

- planning
- progress calculation
- milestone calculation
- stall detection
- coaching input generation

## Testing Plan

## 1. Unit Tests

Prioritize unit coverage for:

- plan generation
- goal progress formulas
- milestone generation
- stall detection
- pace projection
- maintenance-mode transitions

## 2. UI Flow Tests

Add end-to-end tests for:

- new-user goal onboarding
- plan review approval
- first Daily Pulse
- goal detail navigation
- achievement flow

## 3. Local vs Live Verification

Every milestone should be verified in:

- local mode
- live mode with Convex enabled

## 4. Device Verification

Because onboarding will become more complex, verify on:

- iPhone simulator
- Android emulator
- web only as secondary support

This feature should be designed mobile-first.

## Recommended Phases

## Phase 0: Product and schema alignment

Deliverables:

- finalize life area taxonomy
- finalize goal type model
- finalize journey-goal UX decision
- add shared types
- add Convex schema and local persistence support

Success criteria:

- the app can store goals and milestones without yet using them everywhere

## Phase 1: Planning engine foundation

Deliverables:

- goal preset registry
- onboarding prompt definitions
- deterministic plan generator
- milestone generator
- progress calculators

Success criteria:

- given onboarding answers, the app can generate a stable plan object locally

## Phase 2: Goal-oriented onboarding

Deliverables:

- replace intro onboarding with interactive goal onboarding
- add life-area picker
- add per-area question flows
- add priority ordering
- add quick profile
- add plan review screen
- create goals + modules on approval

Success criteria:

- a new user can complete onboarding and land in a personalized Day 1 flow

## Phase 3: Goal-aware home loop

Deliverables:

- active goal cards on dashboard
- goal detail screen
- rule-based Daily Pulse
- linked quick actions

Success criteria:

- the dashboard clearly answers: what am I trying to achieve, how am I doing, what should I do today

## Phase 4: Weekly coaching and notifications

Deliverables:

- rule-based Weekly Retro
- goal-aware reminder copy
- top-goal emphasis in notifications
- pace and stall indicators

Success criteria:

- the app can explain progress, not just display logs

## Phase 5: Goal lifecycle

Deliverables:

- milestone celebrations
- achievement screen
- next-goal transition flow
- maintenance mode
- achieved-goal archive

Success criteria:

- users can complete goals and continue into the next chapter without losing history

## Phase 6: AI enhancement layer

Deliverables:

- AI-assisted Daily Pulse language
- AI-assisted Weekly Retro language
- AI intervention messaging for stalled goals
- suggested adjustments and pacing changes

Success criteria:

- the app feels like a coach, not only a tracker with rules

## Suggested File and Module Additions

Product and planning:

- `src/goals/lifeAreas.ts`
- `src/goals/goalPresets.ts`
- `src/goals/onboardingPrompts.ts`
- `src/goals/planGenerator.ts`
- `src/goals/progress.ts`
- `src/goals/milestones.ts`
- `src/goals/stallDetection.ts`

Coaching:

- `src/coaching/dailyPulse.ts`
- `src/coaching/weeklyRetro.ts`
- `src/coaching/notificationCopy.ts`
- `src/coaching/goalInsights.ts`

Context and screens:

- `src/contexts/GoalOnboardingContext.tsx`
- `src/screens/goals/GoalDetailScreen.tsx`
- `src/screens/goals/GoalArchiveScreen.tsx`
- `src/screens/auth/GoalOnboardingFlow.tsx`
- `src/screens/auth/PlanReviewScreen.tsx`
- `src/screens/auth/FirstDailyPulseScreen.tsx`

Backend:

- `convex/goals.ts`
- `convex/goalMilestones.ts`
- `convex/goalPlanning.ts`

## Main Risks

### 1. Trying to build AI-first instead of system-first

If plan generation, Daily Pulse, and Weekly Retro are all blocked on LLM quality, implementation will slow down and testing will become fragile.

### 2. Overcomplicating onboarding

The vision is conversational, but the implementation must remain fast. Too many screens or too much typing will hurt completion.

### 3. Mixing goal progress and module score into one concept

These should remain related but distinct. If they blur together, the UX will become confusing.

### 4. Breaking existing users

Legacy module-first users need a safe migration path.

### 5. Underestimating dual-mode complexity

Anything added to local mode but not live mode will create product drift.

## Practical Recommendation

If only one slice should be built first, build this:

- shared goal model
- deterministic plan generator
- new onboarding flow
- goal cards on dashboard
- rule-based Daily Pulse

That is the smallest version that actually changes the identity of the app.

## Final Outcome

When this roadmap is complete, LifePulse will no longer feel like:

- “here are some modules, start tracking”

It will feel like:

- “here is what I am trying to become”
- “here is my plan”
- “here is what matters today”
- “here is whether I am actually moving toward it”

That is the right implementation target for the goal-oriented shift.
