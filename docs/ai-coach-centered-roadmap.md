# AI Coach Centered Roadmap

## Why This Needs Its Own Plan

The goal-oriented roadmap is necessary, but it is not enough on its own.

If LifePulse stops at:

- goals
- modules
- scoring
- progress bars

then it becomes a better tracker, but not yet the product the vision describes.

The stronger target is:

- the user tells LifePulse what they are trying to become
- the app turns that into a plan
- the AI coach becomes the layer that tells them what matters today, what is slipping, what is improving, and what to do next

That means the AI coach should not be treated as a side feature or a later polish pass. It should be treated as the main user-facing behavior layer that sits on top of goals, modules, entries, and scores.

## Product Stack

The product should be understood as:

- goals are intent
- modules are measurement
- entries are evidence
- scores are signals
- the AI coach is interpretation and guidance

A useful shorthand:

- goals answer: `what am I trying to achieve?`
- modules answer: `what should be measured?`
- entries answer: `what happened?`
- scores answer: `how well am I aligning?`
- the AI coach answers: `what should I do next?`

## What The Coach Must Own

The coach should become responsible for five recurring jobs.

## 1. Planning

At onboarding, the coach should:

- interpret the user's stated goals
- generate a personalized starting plan
- explain why those modules and daily goals were chosen
- help the user review and adjust the plan

Important:

The first version of planning should still be deterministic under the hood. The coach can narrate and present the plan, but the module generation logic should begin as templates and rules, not open-ended AI.

## 2. Daily Guidance

This is the Daily Pulse layer.

Every day, the coach should:

- look at active goals
- prioritize the highest-leverage goal
- check what is incomplete
- detect streak risk
- detect milestone proximity
- produce 2-3 focus items, not 20 tasks

The coach should make the app feel like:

- “here are the three things that matter most today”

not:

- “here is your whole tracking system, go figure it out”

## 3. Reflection

This is the Weekly Retro layer.

Every week, the coach should:

- summarize progress by goal
- identify strongest area
- identify weakest area
- spot stalling patterns
- explain likely causes
- suggest the next adjustment

This is the difference between:

- seeing a flat line

and

- understanding why the flat line happened

## 4. Intervention

The coach should notice when:

- a target goal has stalled
- a consistency goal is slipping
- logging has dropped off
- the user keeps missing the same leverage point

Then it should intervene with:

- an explanation
- one practical focus
- a tone that matches the situation

## 5. Transition

When goals are achieved, paused, or abandoned, the coach should guide the transition.

It should help the user answer:

- what now?
- maintain?
- push further?
- pause?
- set the next goal?

Without this, the product still feels like a tracker. With this, it becomes a coaching loop.

## Implementation Principles

## 1. Structured outputs first

Do not let the first implementation of the coach be a freeform chatbot blob.

Every coach surface should have a typed contract.

Examples:

- `DailyPulseOutput`
- `WeeklyRetroOutput`
- `GoalInterventionOutput`
- `GoalTransitionOutput`
- `GoalAwareNotification`

The rendered text can be AI-generated, but the structure should stay predictable.

## 2. Deterministic context, AI narration

The best architecture for this codebase is:

- deterministic context builder
- deterministic policy engine
- optional LLM narration layer

Meaning:

- the app decides what matters using real rules and data
- the LLM helps explain it naturally

That keeps the coach:

- testable
- cheaper to run
- more reliable
- easier to debug

## 3. Every coach recommendation should point to an action

The coach should not just comment.

It should be able to route the user into:

- quick log
- module detail
- full daily log
- goal detail
- goal transition flow
- goal edit or re-plan flow

If a coach insight cannot lead to an action, it will feel ornamental.

## 4. The coach should feel persistent, not stateless

Over time, the coach should feel like it remembers:

- what the user is trying to do
- what has been slipping recently
- what it already suggested
- which tone works for that user

That does not mean full conversational memory on day one, but it does mean planning for coach state.

## 5. The coach should degrade gracefully

If the LLM is unavailable, the app should still provide:

- a valid Daily Pulse
- a valid Weekly Retro
- safe intervention messages
- basic goal-aware reminder copy

The product should never become empty just because AI is offline.

## Recommended Technical Architecture

Create a dedicated coaching layer such as:

- `src/coaching/contracts.ts`
- `src/coaching/contextBuilder.ts`
- `src/coaching/policy.ts`
- `src/coaching/dailyPulse.ts`
- `src/coaching/weeklyRetro.ts`
- `src/coaching/interventions.ts`
- `src/coaching/goalTransitions.ts`
- `src/coaching/notificationCopy.ts`
- `src/coaching/renderers.ts`

### `contracts.ts`

Defines typed outputs for all coach surfaces.

### `contextBuilder.ts`

Builds the raw structured input for the coach from:

- active goals
- priorities
- recent entries
- module scores
- incomplete required fields
- streaks
- milestones
- reminder schedules
- wake and sleep profile

### `policy.ts`

Contains deterministic decision rules such as:

- which goal is top priority today
- whether a goal is stalled
- whether a streak is at risk
- whether the user is near a milestone
- what the one big focus is this week

### Surface builders

Each surface builder converts policy output into a coach artifact:

- Daily Pulse
- Weekly Retro
- intervention note
- transition suggestion
- notification copy

### `renderers.ts`

Converts structured artifacts into:

- plain deterministic text
- or AI-enhanced text if an LLM is enabled

## Coach Surfaces

## 1. Onboarding Review

The coach should present the generated plan in a personal voice.

Not:

- “Here are your modules.”

But:

- “Based on what you told me, I set up these modules because they support your top priorities.”

## 2. Daily Pulse

This should become the most important dashboard surface.

Recommended dashboard order:

- greeting
- active goals
- Daily Pulse
- modules
- quick log

The Daily Pulse should answer:

- what matters today?
- what is at risk?
- what is worth protecting?

## 3. Weekly Retro

This should become a reusable product artifact, not just a trends footnote.

It should eventually be accessible from:

- dashboard
- trends
- goal detail

## 4. Goal Detail

Each goal detail screen should include a coach note.

Examples:

- on track
- stalled
- ahead of pace
- needing reset

This makes goals feel alive rather than static.

## 5. Notifications

Notifications should stop being generic module reminders and become goal-aware nudges.

Even if schedules remain module-based under the hood, the copy should reflect:

- priority
- pace
- streak
- milestone proximity

## 6. Achievement and Transition Screens

The coach should own the tone of:

- celebration
- identity reinforcement
- next-goal recommendations

This is where the product can feel truly personal.

## Coach Implementation Phases

## Phase A: Coach shell

Goal:

Create the deterministic backbone of the coach without any LLM dependency.

Deliverables:

- coaching contracts
- context builder
- policy engine
- deterministic Daily Pulse generator
- deterministic Weekly Retro generator
- deterministic notification composer

Success criteria:

- the app can generate useful coaching artifacts entirely from app data

## Phase B: Goal-aware home integration

Goal:

Put the coach into the actual product loop.

Deliverables:

- Daily Pulse card on dashboard
- goal-aware CTA links
- goal detail coach note
- weekly retro screen or section

Success criteria:

- the user encounters the coach every day without needing a separate chat UI

## Phase C: AI language enhancement

Goal:

Layer LLM-driven tone and explanation onto deterministic outputs.

Deliverables:

- Daily Pulse narration
- Weekly Retro narration
- intervention copy
- achievement copy
- notification copy improvement

Success criteria:

- the product feels coached, not merely computed

## Phase D: Intervention engine

Goal:

Make the coach proactive instead of passive.

Deliverables:

- stalling detection
- streak-risk detection
- pace warnings
- suggested adjustments
- maintenance-mode suggestions

Success criteria:

- the coach notices patterns and responds before the user drifts too far

## Phase E: Conversational coach

Goal:

Add a direct conversation layer only after the coaching system is already strong.

Deliverables:

- ask-the-coach screen
- contextual follow-up prompts
- coach memory scaffolding
- goal-specific Q&A

Success criteria:

- chat becomes a useful extension of the coach, not the only place where intelligence exists

## What Not To Do

## 1. Do not start with an unrestricted chatbot

If the first coach experience is just a chat box, the product will feel vague and harder to trust.

The coach should first show up in product-native surfaces:

- Daily Pulse
- Weekly Retro
- goal detail
- interventions

## 2. Do not let prompts replace product logic

The LLM should not decide basic truths like:

- whether a goal is on track
- whether a streak is at risk
- whether logging fell off

Those should be computed.

## 3. Do not make every screen call the AI independently

The app should build one coaching layer and reuse it.

Otherwise:

- prompt logic fragments
- outputs become inconsistent
- cost rises
- debugging becomes painful

## Suggested Next Build Order

If the coach really is the center of the product, the next best implementation order is:

1. add goal model and planning engine
2. build deterministic coaching contracts and context builder
3. rebuild onboarding so the coach presents a personalized plan
4. put Daily Pulse on the dashboard
5. build Weekly Retro
6. add goal detail coach notes
7. add intervention logic
8. add achievement and transition coaching
9. layer AI narration on top
10. only then add direct chat

## Final Product Standard

The app should eventually feel like this:

- onboarding says: “tell me what you're trying to become”
- home says: “here's what matters today”
- midweek says: “you're slipping here”
- weekly review says: “here's why the week went the way it did”
- achievement says: “you did this, now here’s what comes next”

That is what it means for LifePulse to be centered around the AI coach rather than merely containing one.
