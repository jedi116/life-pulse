# LifePulse Docs

This folder is the living product and planning space for LifePulse.

The goal is to keep two things clear over time:

1. What the app is today
2. What we may want to improve next

## Current Documents

- [App Overview](./app-overview.md)
  A detailed description of the app, its product model, the current user experience, and the features that exist in the codebase today.

- [Improvement Brainstorm](./improvement-brainstorm.md)
  A structured list of improvement areas, open product questions, and brainstorming directions for future iterations.

- [Goal-Oriented Implementation Plan](./goal-oriented-implementation-plan.md)
  A phased technical and product roadmap for shifting LifePulse from a generic life tracker into a goal-centered coaching system.

- [AI Coach Centered Roadmap](./ai-coach-centered-roadmap.md)
  A dedicated implementation plan for making the AI coach the main user-facing layer across onboarding, Daily Pulse, retrospectives, interventions, and goal transitions.

- [Goals Implementation Details](./goals-implementation-details.md)
  A backend-focused explanation of the new goals table, milestones, progress computation, and the current goal API surface.

- [AI Coach Implementation Details](./ai-coach-implementation-details.md)
  A detailed explanation of how the deterministic coach, Convex cache, live generation path, and fallback behavior now work together.

- [LLM Request Flow](./llm-request-flow.md)
  The exact request lifecycle for live coach generation, including environment variables, request boundaries, validation, caching, and failure handling.

- [Review Status And Next Steps](./review-status-and-next-steps.md)
  A concise reviewer-oriented guide to what is implemented now, what is still missing, and which files matter most in the new architecture.

- [React Review Map](./react-review-map.md)
  A review-oriented map of the app for people who are stronger in React than in React Native, including the boot order, routing layers, state boundaries, and backend review path.

## Suggested Future Documents

As the app grows, this folder can naturally expand with more focused docs such as:

- `scoring-model.md`
- `module-builder-spec.md`
- `notifications-and-reminders.md`
- `backend-live-mode.md`
- `design-principles.md`
- `release-notes.md`
- `experiments.md`

## Documentation Notes

- These docs should describe the current state of the app as accurately as possible.
- If a feature is only partially implemented, say so clearly.
- Prefer explaining the product in plain English before getting technical.
- When new features are added, update the overview first, then add deeper documents as needed.
