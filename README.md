# LifePulse

LifePulse is a React Native accountability tracker built with Expo. It helps you measure multiple areas of life such as fitness, learning, and spiritual habits through configurable modules, daily logging, scoring, streaks, trends, reminders, and a strict-mode mindset.

This repository was bootstrapped directly from the product requirements in [lifepulse-requirements.md](/Users/yididiaseifubelay/Projects/life-pulse/lifepulse-requirements.md) and currently ships as a working local-first app scaffold with Convex and Clerk integration points prepared for the next step.

## What Is In This Repo

The project currently includes:

- Expo + TypeScript app setup
- Manual React Navigation structure with auth flow, tabs, and nested stacks
- A full local app state layer with persistence via AsyncStorage
- Pre-seeded built-in modules:
  - Fitness & Body
  - Knowledge & Skills
  - Spiritual Life
- All 12 field renderer types from the requirements
- Dashboard, log, trends, settings, module manager, module detail, import preview, and module builder flows
- Scoring, streak, completion, and trend helpers
- Offline queue scaffolding and local persistence
- Config import/export helpers
- Notification scheduling helpers
- Convex schema and server file scaffolding

## Current Implementation Status

The app is intentionally split into two layers:

1. Current working app behavior
   - Runs locally without needing a live backend
   - Uses persisted device state from [AppContext.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/AppContext.tsx)
   - Seeds demo user data and built-in modules during sign-up
   - Supports creating/editing modules, logging entries, viewing scores, and importing/exporting configs

2. Future backend integration layer
   - Convex files exist in [/Users/yididiaseifubelay/Projects/life-pulse/convex](/Users/yididiaseifubelay/Projects/life-pulse/convex)
   - Clerk and Convex env vars are documented in [.env.example](/Users/yididiaseifubelay/Projects/life-pulse/.env.example)
   - The generated Convex client and live auth wiring are not connected yet

That means the repo is already useful for UI, state, navigation, and product iteration, while still being ready for a real backend hookup.

## Tech Stack

- Framework: Expo SDK 55 + React Native 0.83.2
- Core runtime: React 19.2.0 + React Native 0.83.2 on Expo 55.0.9
- Language: TypeScript
- Navigation: React Navigation v7
- State: React Context + reducer
- Persistence: AsyncStorage
- Forms: local controlled inputs, plus builder-friendly typed models
- Validation: Zod
- Notifications: `expo-notifications`
- Import/Export: `expo-document-picker`, `expo-file-system`, `expo-sharing`
- Images: `expo-image-picker`
- Theming: Tamagui config + custom palette helpers
- Charts: lightweight SVG-based custom trend charts
- Backend scaffolding: Convex + Clerk placeholders

The project intentionally targets the latest stable Expo-managed stack. React Native 0.84.1 is newer overall, but stable Expo 55 currently uses React Native 0.83.2.

## Important Notes Before You Run It

- Install dependencies with `npm install`
  - The project is now pinned to the stable Expo SDK 55 dependency set and `npx expo install --check` passes.
- `npm run typecheck` passes in the current repo state.
- The app is local-first right now.
  - The auth screens behave like a local demo auth flow.
  - Convex and Clerk files are scaffolded, not fully wired.
- `package-lock.json` is present and reflects the successful install path.

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm
- Xcode for iOS simulator work
- Android Studio for Android emulator work
- Expo CLI via `npx expo`

### Install

```bash
npm install
```

### Run

```bash
npm start
```

Then choose a target:

- `i` for iOS simulator
- `a` for Android emulator
- `w` for web preview if needed

You can also run:

```bash
npm run ios
npm run android
npm run web
```

### Typecheck

```bash
npm run typecheck
```

## Environment Variables

Copy the values you need from [.env.example](/Users/yididiaseifubelay/Projects/life-pulse/.env.example):

```env
EXPO_PUBLIC_CONVEX_URL=https://your-project.convex.cloud
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_replace_me
CLERK_JWT_ISSUER_DOMAIN=https://your-clerk-domain.clerk.accounts.dev
```

Right now these are primarily placeholders for the next integration phase.

## Project Structure

```text
life-pulse/
├── App.tsx
├── app.json
├── package.json
├── tamagui.config.ts
├── lifepulse-requirements.md
├── convex/
│   ├── schema.ts
│   ├── auth.config.ts
│   ├── users.ts
│   ├── modules.ts
│   ├── entries.ts
│   ├── scores.ts
│   ├── streaks.ts
│   ├── dashboard.ts
│   ├── analytics.ts
│   ├── seed.ts
│   ├── crons.ts
│   └── helpers/
├── src/
│   ├── components/
│   │   ├── common/
│   │   ├── dashboard/
│   │   ├── log/
│   │   ├── charts/
│   │   └── fields/
│   ├── contexts/
│   ├── data/
│   ├── hooks/
│   ├── lib/
│   ├── navigation/
│   ├── screens/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── log/
│   │   ├── trends/
│   │   └── settings/
│   └── types/
└── README.md
```

## Core App Flows

### 1. Auth

Files:

- [SignInScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/auth/SignInScreen.tsx)
- [SignUpScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/auth/SignUpScreen.tsx)
- [useAuth.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/hooks/useAuth.ts)

Behavior:

- Sign-up creates a local user
- Built-in modules are seeded immediately
- Sign-in is currently local/demo behavior against persisted app state

### 2. Dashboard

Files:

- [DashboardScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/dashboard/DashboardScreen.tsx)
- [LifeScoreCard.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/components/dashboard/LifeScoreCard.tsx)
- [ModuleCard.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/components/dashboard/ModuleCard.tsx)

Behavior:

- Shows overall Life Score
- Supports daily/weekly toggling
- Lists module cards with:
  - score
  - streak
  - goals met
  - quick boolean logging
- Shows incomplete banners for modules with required fields still missing

### 3. Logging

Files:

- [LogScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/log/LogScreen.tsx)
- [ModuleAccordion.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/components/log/ModuleAccordion.tsx)
- [DateSelector.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/components/log/DateSelector.tsx)

Behavior:

- Lets the user choose a date within a week strip
- Enforces strict mode locking for older dates
- Renders fields dynamically per active module
- Saves changes into local app state
- Shows save state feedback

### 4. Trends

Files:

- [TrendsScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/trends/TrendsScreen.tsx)
- [FieldTrendScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/trends/FieldTrendScreen.tsx)
- [TrendChart.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/components/charts/TrendChart.tsx)

Behavior:

- Life score trend over time
- Per-module trend cards
- Field drill-down for numeric-compatible fields
- Streak overview

### 5. Settings and Module Management

Files:

- [SettingsScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/SettingsScreen.tsx)
- [ModuleManagerScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/ModuleManagerScreen.tsx)
- [ImportPreviewScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/ImportPreviewScreen.tsx)

Behavior:

- Profile and preferences
- Theme and default-view settings
- Strict mode toggle
- Notifications master toggle
- Create/edit/reorder/export/import/deactivate/delete modules

### 6. Module Builder Wizard

Files:

- [ModuleBuilderContext.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/ModuleBuilderContext.tsx)
- [ModuleBuilderBasicsScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/module-builder/ModuleBuilderBasicsScreen.tsx)
- [ModuleBuilderFieldsScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/module-builder/ModuleBuilderFieldsScreen.tsx)
- [ModuleBuilderGoalsScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/module-builder/ModuleBuilderGoalsScreen.tsx)
- [ModuleBuilderRemindersScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/module-builder/ModuleBuilderRemindersScreen.tsx)
- [ModuleBuilderReviewScreen.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/screens/settings/module-builder/ModuleBuilderReviewScreen.tsx)

Behavior:

- Multi-step create/edit flow
- Supports:
  - module basics
  - fields
  - goals
  - reminders
  - review/save

## Field Types Implemented

All 12 field types from the requirements are present in [/Users/yididiaseifubelay/Projects/life-pulse/src/components/fields](/Users/yididiaseifubelay/Projects/life-pulse/src/components/fields):

- `number`
- `duration`
- `boolean`
- `rating`
- `text`
- `counter`
- `checklist`
- `select`
- `multi_select`
- `time_of_day`
- `photo`
- `percentage`

The dispatcher is [FieldRenderer.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/components/fields/FieldRenderer.tsx).

## Data, Scoring, and State

### Shared Types

See:

- [src/types/index.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/types/index.ts)
- [src/types/navigation.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/types/navigation.ts)

### Local App State

See:

- [AppContext.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/AppContext.tsx)

Responsibilities:

- hydrate persisted state
- manage user/modules/entries/offline queue
- seed built-in modules
- create/update/delete modules
- save entries
- compute dashboard/trend data via helpers

### Scoring Logic

See:

- [scoring.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/scoring.ts)

Includes:

- goal percentage calculation
- module score calculation
- weighted Life Score calculation
- streak calculation
- field trend extraction
- completion checks

### Date Utilities

See:

- [dateUtils.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/dateUtils.ts)

Includes:

- day/week formatting helpers
- strict mode lock checks
- period range helpers
- date key conversions

## Import / Export

See:

- [configIO.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/configIO.ts)
- [validation.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/validation.ts)

Supported:

- export a single module
- export all modules
- import a module config
- import a module bundle
- preview imported modules before saving

## Offline and Persistence

See:

- [offlineQueue.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/offlineQueue.ts)
- [useOfflineQueue.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/hooks/useOfflineQueue.ts)
- [useConnectivity.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/hooks/useConnectivity.ts)

Current behavior:

- entries can be marked for offline sync behavior in local state
- queue items are stored in app state
- app persistence uses AsyncStorage
- queue draining is scaffolded for online restoration

This is sufficient for UI behavior and local persistence, but real server reconciliation will happen once Convex mutations are wired in.

## Notifications

See:

- [notifications.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/lib/notifications.ts)

Current status:

- permission request helper exists
- reminder scheduling helper exists
- full notification syncing helper exists
- the app does not yet automatically sync reminder schedules on every config change

## Navigation

The app uses manual React Navigation stacks and tabs, matching the requirements direction.

Key files:

- [RootNavigator.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/RootNavigator.tsx)
- [MainTabNavigator.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/MainTabNavigator.tsx)
- [AuthNavigator.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/AuthNavigator.tsx)
- [DashboardStack.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/DashboardStack.tsx)
- [LogStack.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/LogStack.tsx)
- [TrendsStack.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/TrendsStack.tsx)
- [SettingsStack.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/SettingsStack.tsx)
- [linking.ts](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/linking.ts)

High-level structure:

```text
Root
├── Auth
│   ├── SignIn
│   └── SignUp
└── Main Tabs
    ├── Home
    │   ├── Dashboard
    │   └── ModuleDetail
    ├── Log
    │   └── LogScreen
    ├── Trends
    │   ├── Trends
    │   └── FieldTrend
    └── Settings
        ├── Settings
        ├── ModuleManager
        ├── ImportPreview
        ├── ModuleEditor
        └── ModuleBuilder Wizard
```

## Convex Scaffolding

The Convex files in [/Users/yididiaseifubelay/Projects/life-pulse/convex](/Users/yididiaseifubelay/Projects/life-pulse/convex) are included to match the product blueprint and make the next backend phase straightforward.

Included:

- [schema.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/schema.ts)
- [users.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/users.ts)
- [modules.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/modules.ts)
- [entries.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/entries.ts)
- [scores.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/scores.ts)
- [streaks.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/streaks.ts)
- [dashboard.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/dashboard.ts)
- [analytics.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/analytics.ts)
- [seed.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/seed.ts)
- [crons.ts](/Users/yididiaseifubelay/Projects/life-pulse/convex/crons.ts)

Current status:

- schema reflects the requirements model closely
- helper/server files are placeholders, not production Convex logic yet
- generated Convex client code is intentionally not checked in

## Scripts

From [package.json](/Users/yididiaseifubelay/Projects/life-pulse/package.json):

- `npm start` - start Expo dev server
- `npm run ios` - run iOS
- `npm run android` - run Android
- `npm run web` - run web preview
- `npm run typecheck` - TypeScript validation

## Known Gaps and Caveats

- Clerk is not fully wired into the running app yet
- Convex mutations/queries are scaffolded, not connected
- Notification sync is not automatically triggered from settings/module changes yet
- Offline queue is modeled locally, but real server conflict resolution is still future work
- Charts are currently custom SVG charts for compatibility
  - The original requirements called for Victory charts
  - `victory-native` remains listed in dependencies, but the actual chart component is currently hand-rendered with `react-native-svg`
- Core dependencies are pinned to the stable Expo SDK 55 compatibility set
- Absolute newest package releases are not always the right choice for Expo-managed apps
  - Example: React Native 0.84.1 is newer overall, but stable Expo 55 officially uses React Native 0.83.2
- The install reported a small number of upstream vulnerabilities from transitive dependencies

## Recommended Next Steps

If you want to move this from a strong scaffold into a production-ready app, the next priorities are:

1. Wire real Clerk auth into [App.tsx](/Users/yididiaseifubelay/Projects/life-pulse/App.tsx) and [RootNavigator.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/RootNavigator.tsx).
2. Run `convex dev`, generate client code, and replace local-only state mutations with real Convex queries/mutations.
3. Sync reminders automatically after module saves/imports/settings changes.
4. Strengthen offline queue reconciliation against server writes.
5. Decide whether to keep the current SVG trend charts or migrate back to a compatible Victory setup.
6. Add tests for scoring, import validation, and strict mode behavior.

## Source of Truth

The original feature blueprint is:

- [lifepulse-requirements.md](/Users/yididiaseifubelay/Projects/life-pulse/lifepulse-requirements.md)

The current implementation source of truth is:

- [App.tsx](/Users/yididiaseifubelay/Projects/life-pulse/App.tsx)
- [AppContext.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/contexts/AppContext.tsx)
- [RootNavigator.tsx](/Users/yididiaseifubelay/Projects/life-pulse/src/navigation/RootNavigator.tsx)
