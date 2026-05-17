# LLM Request Flow

## Purpose

This document explains exactly how LifePulse currently handles coach-related LLM requests in live mode.

This is the implementation detail companion to:

- `docs/ai-coach-implementation-details.md`

## Current Scope

Right now the LLM integration is only used for:

- daily coach pulse copy augmentation

It is not yet used for:

- onboarding plan generation
- weekly retro generation
- interventions
- notifications
- goal transitions

## Runtime Boundary

The LLM request runs in a Convex action, not in the Expo client.

Current file:

- `convex/coachNode.ts`

This matters because:

- API keys stay server-side
- the app client never talks directly to the model provider
- request/response logging can be centralized
- fallback behavior can be enforced in one place

## Request Pipeline

### 1. Client asks for today’s snapshot

`LiveAppProvider` subscribes to:

- `coach.getLatestDailyPulse`

for today’s date.

If a snapshot exists, the client uses it immediately.

If it does not exist, the provider triggers:

- `coachNode.generateDailyPulse`

### 2. Convex query builds context

`coach.getDailyPulseContext` collects:

- the current user
- active modules
- entries
- active goals
- a deterministic coach snapshot
- small dashboard summaries
- any existing cached snapshot for that day

### 3. Action hashes the input

The action computes an `inputHash` from the structured context.

Purpose:

- detect whether the same input generated the result
- support debugging and future deduplication

### 4. Action decides whether to call the model

If the required environment variables are missing, the action does not fail the feature.

It stores and returns a deterministic snapshot instead.

### 5. Action sends an OpenAI-compatible chat completion request

Current transport:

- HTTP `POST`
- endpoint: `${LIFEPULSE_COACH_API_BASE_URL}/chat/completions`
- `response_format: { type: "json_object" }`

Current headers:

- `Authorization: Bearer ...`
- `Content-Type: application/json`
- `X-Client-Request-Id: ...`

### 6. Action validates JSON output

The model must return JSON with:

- `headline`
- `summary`
- `focusItems`
- `weeklyInsight`

Validation is done with `zod` in `convex/coachNode.ts`.

If validation fails:

- the run is recorded as failed
- deterministic output is stored and returned

### 7. Action merges safe fields only

The returned LLM JSON only overrides copy fields.

Preserved from the deterministic base:

- `moduleId`
- `priority`
- `progressLabel`
- `action.type`
- `action.moduleId`
- focus item ordering

### 8. Action stores snapshot and run log

The final result is persisted through:

- `coach.storeDailyPulseResult`

That mutation upserts the product-facing snapshot and inserts a run log row.

## Environment Variables

The current implementation reads these variables in `convex/coachNode.ts`:

- `LIFEPULSE_COACH_ENABLED`
- `LIFEPULSE_COACH_API_KEY`
- `LIFEPULSE_COACH_MODEL`
- `LIFEPULSE_COACH_API_BASE_URL`

### Behavior

#### `LIFEPULSE_COACH_ENABLED`

- if set to `false`, the LLM path is disabled
- the app stores deterministic coach output instead

#### `LIFEPULSE_COACH_API_KEY`

- required for live LLM requests

#### `LIFEPULSE_COACH_MODEL`

- required for live LLM requests

#### `LIFEPULSE_COACH_API_BASE_URL`

- optional
- defaults to `https://api.openai.com/v1`

This means the implementation is currently OpenAI-compatible rather than hard-coded to a single SDK.

## Why No Client-Side LLM Calls

The app client should not own:

- model keys
- request retries
- provider-specific formatting
- snapshot caching
- failure fallback policy

Convex is the better boundary because it can:

- read application data safely
- persist outputs centrally
- apply the same behavior for every client

## Failure Modes

### Missing config

Result:

- deterministic snapshot stored
- `coachRuns.status = "skipped"`

### Provider/network error

Result:

- deterministic snapshot stored
- `coachRuns.status = "failed"`
- `errorMessage` recorded

### Invalid model output

Result:

- deterministic snapshot stored
- `coachRuns.status = "failed"`
- validation failure message recorded

### Success

Result:

- merged snapshot stored
- `coachRuns.status = "succeeded"`
- token and request metadata recorded when available

## Privacy and Logging

Current implementation stores:

- input hash
- prompt version
- context version
- request id
- token counts
- latency
- error message

Current implementation does not store:

- raw model prompt
- raw provider response body

That is the safer default for user-sensitive coaching data.

## Why This Is Not Yet Full AI Planning

The current integration is intentionally conservative.

The model is not yet being used for:

- generating goals
- designing modules from scratch
- deciding the user’s top priority
- inventing milestones

That larger planning layer should come later and should still be structured, auditable, and cacheable through Convex actions.

## Recommended Next Step

Add a second action with the same pattern for:

- weekly retro generation

Then use the same cache/log architecture for:

- interventions
- transition coaching
- goal-aware notification copy
