# React Review Map

## Purpose

This guide is for reviewing LifePulse if you are comfortable with React but less familiar with React Native or Expo.

The short version:

- treat Expo as the bootloader
- treat `App.tsx` like your normal React root
- treat React Navigation like your router
- treat `LiveAppProvider` and `LocalAppProvider` like your app data layer
- treat `convex/*.ts` as backend endpoints

## Frontend Entry Point

Expo boots the app through:

- `expo/AppEntry`

But the real application root you should review is:

- `App.tsx`

That file is the equivalent of your normal web `App.tsx`.

## App Boot Order

The runtime stack from top to bottom is:

1. `SafeAreaProvider`
2. `AppInfraProvider`
3. `AppProvider`
4. `AppThemeProvider`
5. `RootNavigator`

If you only want the “what actually runs” path, that is it.

## What Each Layer Does

### `AppInfraProvider`

File:

- `src/providers/AppInfraProvider.tsx`

Role:

- wires in Clerk auth
- wires in Convex client
- only activates when live backend mode is enabled

If live backend is disabled, this provider is effectively a passthrough.

### `AppProvider`

File:

- `src/contexts/AppContext.tsx`

Role:

- chooses local mode or live mode
- wraps children with either:
  - `LocalAppProvider`
  - `LiveAppProvider`

This is the easiest place to understand whether a feature is local-only, live-only, or shared.

### `RootNavigator`

File:

- `src/navigation/RootNavigator.tsx`

Role:

- top-level router boundary
- shows loading state
- shows auth configuration error state
- chooses between:
  - `AuthNavigator`
  - `MainTabNavigator`

This is conceptually your top-level route switch.

## Navigation Structure

### Auth flow

File:

- `src/navigation/AuthNavigator.tsx`

Screens:

- `OnboardingScreen`
- `SignInScreen`
- `SignUpScreen`

### Main app tabs

File:

- `src/navigation/MainTabNavigator.tsx`

Tabs:

- `DashboardTab`
- `LogTab`
- `TrendsTab`
- `SettingsTab`

Each tab points to a stack navigator.

### Tab stacks

Files:

- `src/navigation/DashboardStack.tsx`
- `src/navigation/LogStack.tsx`
- `src/navigation/TrendsStack.tsx`
- `src/navigation/SettingsStack.tsx`

If you know React Router, think of these as route groups with nested screens.

## Best Frontend Review Order

If you want the shortest path through the app:

1. `App.tsx`
2. `src/contexts/AppContext.tsx`
3. `src/contexts/LiveAppProvider.tsx`
4. `src/contexts/LocalAppProvider.tsx`
5. `src/navigation/RootNavigator.tsx`
6. `src/navigation/MainTabNavigator.tsx`
7. `src/screens/dashboard/DashboardScreen.tsx`
8. `src/components/dashboard/CoachCard.tsx`
9. `src/screens/log/LogScreen.tsx`
10. `src/screens/trends/TrendsScreen.tsx`
11. `src/screens/settings/SettingsScreen.tsx`

That sequence will show you the main product loop before you get lost in supporting screens.

## Where State Actually Lives

For product behavior, the most important file is:

- `src/contexts/appContextShared.ts`

That file defines the app-facing interface exposed to screens.

If something exists in Convex but does not show up in `AppContextValue`, it is probably not yet wired into the UI.

That is a very useful review shortcut.

## Backend Entry Point

There is no single `server.ts`.

Convex treats each exported function in `convex/*.ts` as part of the backend API.

So the backend should be reviewed in this order:

1. `convex/schema.ts`
2. `convex/users.ts`
3. `convex/modules.ts`
4. `convex/entries.ts`
5. `convex/goals.ts`
6. `convex/coach.ts`
7. `convex/coachNode.ts`

## Backend Review Heuristic

Use this rule:

- `query` = read endpoint
- `mutation` = write endpoint
- `action` = async/external side effects, including LLM calls

In this repo:

- `convex/coachNode.ts` is the LLM boundary
- `convex/coach.ts` is the cache/context layer
- `convex/goals.ts` is the new goal API surface

## Files You Can Usually Ignore On First Pass

These are lower priority for a first review:

- `convex/_generated/*`
- `src/types/navigation.ts`
- E2E helpers until you care about test coverage
- deep screen styling details

## Fast Mental Model

If you want one sentence per layer:

- `App.tsx` boots the app
- `AppInfraProvider` wires vendors
- `AppProvider` chooses local vs live data mode
- `RootNavigator` chooses auth vs main app
- tab stacks choose screens
- screens call the app context
- live app context talks to Convex
- Convex files are the backend API

## Best Review Questions

When reading this app, the highest-signal questions are:

1. Is the feature exposed through `AppContextValue`?
2. If live mode exists, is there also a sane local fallback?
3. Is a Convex function actually called from the app?
4. Does the deterministic layer still work when the backend/LLM path fails?
5. Are we duplicating logic between frontend and backend?

Those questions will catch most product and code quality issues faster than reading file-by-file.
