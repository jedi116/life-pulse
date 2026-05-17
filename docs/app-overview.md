# LifePulse App Overview

## What LifePulse Is

LifePulse is a modular personal accountability app designed to help a person track multiple areas of life in one place instead of spreading them across separate habit trackers, notes apps, spreadsheets, reminders, and journals.

The app is built around the idea that a person does not only want to track one thing. They want to track a whole life system. That includes physical habits, learning, discipline, spiritual life, routines, and any other domain they decide matters. Instead of forcing every area into the same template, LifePulse lets the user define custom modules with their own fields, goals, reminders, weights, and score contribution.

At its core, LifePulse is trying to answer a simple question:

`How am I actually doing across the areas of life I care about?`

It does that through daily logging, goal evaluation, weighted scoring, streak tracking, trend views, reminders, and module-level customization.

## Current Product Position

Today, LifePulse is a local-first Expo / React Native app with a complete core product loop already in place:

- onboarding
- sign in and sign up flows
- seeded starter modules
- daily and weekly scoring
- streaks
- dashboard summaries
- quick logging
- full logging
- trend analysis
- module creation and editing
- reminders
- import and export of module configs
- device persistence
- offline queue behavior

The app also includes Convex and Clerk integration paths for a live backend mode, but the product is still best understood as local-first right now. If live infrastructure is configured, the app can switch to a backend-backed mode.

## Product Philosophy

LifePulse has a few strong product ideas baked into it already:

- Life is multi-dimensional, so the app is module-based instead of habit-list-based.
- Logging should be flexible, because not everything in life is a boolean yes or no.
- Accountability should feel honest, which is why strict mode exists.
- A score should be useful, but not opaque, so the app also exposes goal breakdowns, streaks, and trends.
- The app should work offline and remain usable even without a live backend.

## Core Product Model

Everything in LifePulse is built on a few core concepts.

### User

Each user has:

- a name
- an email
- a timezone
- app-level settings

User settings currently include:

- default cadence: daily or weekly
- week start day: Sunday or Monday
- notifications enabled
- theme mode: system, light, dark
- theme style: warm, neon, neon_always
- nudge start hour
- strict mode
- streak threshold

### Module

A module is a life area the user wants to track. Examples:

- Fitness & Body
- Knowledge & Skills
- Spiritual Life

Each module has:

- name
- icon
- color
- weight
- description
- fields
- goals
- reminders
- active or inactive status
- built-in or custom status
- sort order

The weight matters because it affects how much that module contributes to the overall Life Score.

### Field

A field is an input inside a module. LifePulse currently supports 12 field types:

- number
- duration
- boolean
- rating
- text
- counter
- checklist
- select
- multi_select
- time_of_day
- photo
- percentage

This gives the app much more range than a normal habit tracker. A module can combine binary actions, journaling, numeric metrics, checklists, dropdowns, time inputs, and even photo-based evidence.

### Goal

Goals define what “success” means for a field. A goal can run on either a daily or weekly cadence.

Supported goal operators include:

- `truthy`
- `gte`
- `lte`
- `eq`
- `between`

This means a module can express goals like:

- pray today
- study at least 60 minutes
- keep calories under 2200
- wake up by 6:30 AM
- stay within a target range

### Reminder

Each module can have its own reminder schedule, message, enabled state, and selected days.

That means reminders are not global only. They can belong directly to a specific life area.

### Entry

An entry is the record of what the user logged for a given module on a given date.

An entry stores:

- the date
- a list of field values
- whether the required fields are complete
- timestamps
- offline sync state when relevant

### Score

The scoring system evaluates how well a module met its goals for a period. A module score is then combined with other active modules using module weights to generate the Life Score.

Important scoring characteristics:

- goals can receive partial credit, not only pass/fail
- weekly scores are averaged across the week
- life score is weighted across active modules
- streaks depend on whether a module score clears the user’s streak threshold

This makes the app feel more nuanced than a pure checkbox streak tool.

## What the User Experiences

## 1. Onboarding

The onboarding flow introduces the app with a clearer product story instead of dropping the user straight into forms.

It currently communicates:

- LifePulse as a home for habits, health, growth, and spiritual life
- fast logging
- trend and momentum visibility

The onboarding experience uses visual previews to show what the app feels like before account creation.

## 2. Authentication

LifePulse supports sign up and sign in flows.

In local-first mode:

- sign up creates a local user
- starter modules are seeded immediately
- sign in works against persisted device state

In live mode:

- Clerk-powered auth is used
- there is support for email verification and bootstrap into the app’s user system

The auth flow already includes:

- a polished sign up screen
- purpose explanation
- password guidance
- error handling
- sign in and sign up routing

## 3. Seeded Starter Experience

New users are not dropped into an empty app. They start with three built-in modules:

### Fitness & Body

Tracks things such as:

- workout completion
- workout type
- workout duration
- workout intensity
- daily steps
- calorie intake
- protein intake
- water intake
- weight
- meals logged
- progress photo

### Knowledge & Skills

Tracks things such as:

- study time
- topic area
- specific topics covered
- what was learned
- resource used
- confidence level
- problems solved

### Spiritual Life

Tracks things such as:

- prayer
- prayer duration
- prayer quality
- Bible reading
- verse studied
- reflection
- church attendance
- prayer focus
- gratitude
- wake-up time

These starter modules already show the range of the system: physical metrics, discipline, reflection, spiritual practice, qualitative notes, and structured goals.

## 4. Dashboard

The dashboard is the command center of the app.

It currently provides:

- a greeting
- the current date
- overall Life Score
- daily or weekly view toggle
- module cards for active modules
- incomplete-module nudges
- quick log access
- streak celebration modal

### Life Score Card

The Life Score card summarizes:

- current score
- score trend vs the previous day
- how many modules are complete
- how many still need attention

### Module Cards

Each module card gives a compact status view:

- module icon and identity
- current score
- goals met vs total goals
- streak information
- remaining required fields
- quick actions

### Nudges

The dashboard includes accountability nudges when required fields are still incomplete after a chosen hour.

This allows the user to shift the tone of the app from passive tracking to active accountability.

### Quick Log

The floating action button opens a quick log sheet.

Quick log is designed for fast capture and supports lightweight field types such as:

- boolean
- number
- counter
- percentage

This lets the user log the essentials without opening the full daily form.

## 5. Daily Log

The daily log screen is the full data-entry surface.

It currently includes:

- date selector
- save state indicator
- dynamic field rendering by module
- strict mode locking for older entries
- deferred save behavior for text-like inputs
- daily summary at the bottom

### Date Selection

The user can move through dates using a week-based selector.

### Strict Mode

Strict mode prevents editing older entries once they are outside the allowed window. This is important because the app is not trying to become a fantasy reconstruction tool. It is trying to reflect what actually happened.

### Save Feedback

The log screen communicates save state clearly:

- idle
- saving
- saved
- offline

### Full Field System

The daily log uses dynamic field rendering, so each module’s form is generated from that module’s field definitions instead of hardcoded screens.

That makes the app extensible by design.

## 6. Module Detail

Each module has its own detail screen that gives the user a deeper view than the dashboard card.

It currently shows:

- the module identity
- module score ring
- daily or weekly cadence toggle
- goal progress bars
- recent entries
- actions to log today or edit the module

This gives each module its own focused accountability dashboard.

## 7. Trends

The trends area is where the app moves from logging into reflection and analysis.

It currently includes:

- life score trend chart
- consistency heatmap
- period filters: week, month, quarter, year
- daily vs weekly cadence toggle
- per-module sparkline cards
- per-module contribution grids
- field-level trend drill-down for numeric-compatible fields
- streak overview across modules

### Life-Level Trends

The app shows how the total life score moves over time.

### Module-Level Trends

Each active module gets its own trend block so the user can see how one life area is moving independently of the rest.

### Field-Level Trends

Numeric-compatible fields can be opened in their own trend detail view, which shows:

- field trend line
- field consistency map
- current value
- average value

This is useful for metrics like:

- steps
- minutes studied
- wake-up time
- rating values
- counters
- percentages

## 8. Settings

The settings area is not just about theme toggles. It is part of the accountability model.

Current settings include:

### Profile & Account

- name
- email
- timezone
- sign out

### Preferences

- default cadence
- week start day
- theme mode
- theme style
- nudge start hour

### Accountability

- strict mode
- streak threshold

### Notifications

- global reminders on or off

### Module Manager Entry Point

- direct link into module management

## 9. Module Manager

Module Manager is a major feature, not a side setting.

It currently supports:

- create new module
- import config file
- export all modules
- activate or deactivate modules
- reorder modules
- edit a module
- export a single module
- soft delete by deactivation
- permanent delete

This means the app is already built to evolve with the user rather than forcing one permanent preset system.

## 10. Module Builder Wizard

Custom module creation is implemented as a five-step builder flow:

1. Basics
2. Fields
3. Goals
4. Reminders
5. Review

### Step 1: Basics

The user defines:

- name
- emoji icon
- color
- description
- module weight

### Step 2: Fields

The user can:

- add fields
- choose field types
- set IDs and labels
- define units
- define options for select-style fields
- set rating max values
- add placeholders
- mark fields as required
- remove fields

### Step 3: Goals

The user can:

- connect goals to fields
- choose daily or weekly cadence
- choose supported goal operators
- define target values
- define max targets for between-style goals
- override labels
- remove goals

### Step 4: Reminders

The user can:

- choose reminder time
- choose reminder days
- customize reminder message
- enable or disable reminders
- add multiple reminders

### Step 5: Review

The user sees a final review of:

- module identity
- fields
- goals
- reminders

Then the module is saved into the user’s system.

## 11. Import and Export

LifePulse already supports module portability.

Current import/export behavior includes:

- export a single module config as JSON
- export all modules as a bundle JSON
- import a module config or module bundle
- preview imported modules before applying them
- import as copy
- replace matching module names

This is a strong long-term product feature because it opens the door to:

- sharing templates
- community-created module packs
- backup and restore
- moving between devices or accounts

## 12. Notifications and Reminders

The app includes reminder scheduling through Expo notifications.

Current capabilities:

- request notification permission
- schedule weekly reminders by weekday and time
- cancel reminder schedules
- sync all reminders from module definitions

Reminder content includes:

- module name
- custom message
- action metadata pointing back toward logging

## 13. Offline and Local-First Behavior

LifePulse is designed to remain usable without a backend connection.

Current local-first behavior includes:

- AsyncStorage persistence
- offline queue items for unsynced writes
- pending sync flags on entries
- connectivity awareness
- automatic cleanup of pending queue items when back online

This is important because the app’s core value is daily trust and consistency. A user should not lose the ability to log because the network is unreliable.

## 14. Themes and Visual Identity

The app already has a product personality beyond generic defaults.

Theme system features include:

- system, light, and dark mode
- warm visual style
- neon visual style
- neon_always option

This suggests the app is already trying to balance seriousness and energy rather than looking like a plain utility form app.

## 15. Architecture and Modes

LifePulse currently has two operating modes:

### Local Mode

This is the main current mode.

- state lives on device
- sign-up seeds starter modules
- logging, trends, and module management work locally

### Live Backend Mode

If Convex and Clerk are configured, the app can switch into a live backend path.

That path already includes support for:

- live user bootstrap
- backend-backed modules
- backend-backed entries
- backend-backed settings and profile updates
- live import and module operations

This matters strategically because the app is already positioned to grow from solo local use into synced use without rewriting the entire product.

## What Makes LifePulse Different

Compared with a simple habit tracker, LifePulse is already more like a life operating system.

Its strongest differentiators today are:

- module-based design instead of a flat habit list
- multiple input types instead of only yes/no habits
- weighted life score instead of disconnected lists
- streaks tied to score thresholds rather than blind checkmarks
- strict mode for data honesty
- custom module builder
- import and export of module configurations
- trend analysis across life areas
- local-first reliability

## Current Strengths

- The app has a clear product point of view.
- The module system is flexible enough to support many use cases.
- The seeded starter experience gives immediate value.
- The field system is much richer than most self-tracking apps.
- Trends, streaks, and scores already create a meaningful feedback loop.
- Module import and export create room for a future ecosystem.
- Local-first behavior makes the app practical even before live sync is fully mature.

## Current Gaps or Constraints

These are not failures. They are just the clearest boundaries of the current version.

- The backend-backed experience is prepared but not the default mental model yet.
- There is no social, coaching, or accountability partner layer yet.
- The product explains what happened, but it still has room to become smarter about what to do next.
- Module sharing exists at the file level, but there is not yet an in-app discovery ecosystem.
- The Life Score is powerful, but some users may still want more explicit score transparency and interpretation.

## Improvement Opportunities

These are the best grounded brainstorming areas based on the current app.

### 1. Faster capture

Questions:

- How can logging become even faster for the most common daily actions?
- Should the app support true one-tap logging from widgets, notifications, or shortcuts?
- Should quick log become the default entry point for some users?

### 2. Better score clarity

Questions:

- Does the user immediately understand why their score changed?
- Should there be a “why your score moved” explanation card?
- Should goal partial credit be shown more explicitly?

### 3. Smarter reflection

Questions:

- What would make trends feel more actionable instead of only descriptive?
- Should the app highlight the biggest positive and negative drivers automatically?
- Should it generate weekly summaries or reflections?

### 4. Stronger retention loops

Questions:

- What happens after the user completes all modules for the day?
- Should there be an end-of-day reflection or recap ritual?
- Should the app celebrate consistency more meaningfully?

### 5. Better module discovery and sharing

Questions:

- Could users browse starter templates beyond the seeded three?
- Could people share module packs with friends, coaches, or communities?
- Should there be recommended templates for different goals and seasons of life?

### 6. Stronger onboarding

Questions:

- Does onboarding help the user decide what to track first?
- Should the user choose a starting mode such as discipline, fitness, spiritual growth, or learning?
- Should the first session guide them to log their first day immediately?

### 7. More intelligent reminders

Questions:

- Should reminders adapt to user behavior instead of only fixed schedules?
- Should the app know when to nudge softly vs firmly?
- Should incomplete high-weight modules generate stronger reminders?

### 8. More useful module detail views

Questions:

- Could module detail show best and worst days?
- Could it show which fields most affect score?
- Could it show longer historical context for one module?

### 9. Trust and honesty features

Questions:

- Is strict mode enough, or should there be visible audit markers for retroactive edits?
- Should the app distinguish same-day logging from later reconstruction?
- Could honesty itself become part of the accountability system?

### 10. Long-term growth direction

Questions:

- Is LifePulse mainly a solo tracker, or should it grow into a coach, planner, or accountability companion?
- Should the app stay focused on self-tracking, or eventually include recommendations and next actions?
- What would make it feel indispensable instead of merely useful?

## Best Short Description

If you need a short product description to reuse elsewhere, this is a strong current version:

LifePulse is a modular accountability app for tracking the parts of life that matter most, from health and learning to discipline and spiritual growth. Users create or customize life modules, log progress through flexible field types, receive reminders, monitor streaks and trends, and see a weighted Life Score that reflects how they are actually doing over time.
