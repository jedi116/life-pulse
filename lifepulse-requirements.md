# LifePulse — Complete Requirements Document
## Personal Accountability Tracker
## Version 1.0 — For Claude Code Implementation

---

## TABLE OF CONTENTS

1. Project Overview
2. Tech Stack & Tooling
3. Data Model (Convex Schema)
4. Field Type System
5. Module System
6. Pre-Built Modules
7. Scoring & Goals Engine
8. Notification System
9. Offline Support
10. Config Import/Export
11. Strict Mode
12. Screen-by-Screen Requirements
13. Navigation Structure
14. Convex Functions Specification
15. Project Structure
16. Seeding & First-Run Flow
17. Styling & Theming
18. Future-Proofing (v1.1, v1.2 Hooks)
19. Implementation Order

---

## 1. PROJECT OVERVIEW

**LifePulse** is a React Native mobile app (iOS + Android) for tracking multiple dimensions of life — fitness, knowledge, spirituality, and anything else the user defines — through a generic, configurable module system. It provides daily/weekly scoring, streak tracking, local notifications, and honest accountability through optional Strict Mode.

**Target user:** The developer themselves (dogfooding), with potential public launch if useful.

**Core philosophy:**
- You can't manage what you don't measure.
- One app for all life dimensions — no more switching between 5 habit trackers.
- Honest data. Strict Mode prevents retroactive edits so you can't lie to yourself.
- Generic enough to track anything via configurable modules and field types.

**MVP Scope (v1.0):**
- Full module system with pre-built templates AND custom module creation
- Daily logging with all field types (12 types)
- Goal tracking with partial credit scoring
- Dashboard with Life Score (weighted)
- Streaks per module
- Local notifications/reminders
- Strict Mode (default ON, toggleable with warning)
- Config import/export (JSON)
- Offline queue with sync
- Trend charts and analytics
- Light/dark/system theme

**Deferred to v1.1+:**
- Health app integration (Apple Health / Google Fit)
- Data export (full entries as JSON/CSV)
- Weekly review flow (guided reflection)
- Accountability partner / sharing features
- Push notifications from server

---

## 2. TECH STACK & TOOLING

| Layer                | Technology                        | Version/Notes                              |
|----------------------|-----------------------------------|--------------------------------------------|
| Framework            | React Native via Expo             | Expo SDK 55 stable, managed workflow       |
| Navigation           | React Navigation v7               | Native stack + bottom tabs                 |
| UI Components        | Tamagui                           | With `@tamagui/config` default theme       |
| Backend / Database   | Convex                            | Real-time, serverless, ACID                |
| Authentication       | Clerk + `@clerk/clerk-expo`       | Email/password + Google + Apple Sign-In    |
| Notifications        | `expo-notifications`              | Local scheduled notifications              |
| Charts               | `victory-native`                  | Trend charts, score visualizations         |
| Offline Queue        | `@react-native-async-storage/async-storage` | Entry queue when offline        |
| Date Handling        | `date-fns`                        | All date math and formatting               |
| File Handling        | `expo-document-picker` + `expo-file-system` + `expo-sharing` | Config import/export |
| Icons                | `@tamagui/lucide-icons`           | Consistent icon set                        |
| Form Management      | `react-hook-form` + `zod`         | Validation for module builder & entries    |
| State (local)        | React Context + `useReducer`      | For offline queue state, UI state          |

### 2.1 Convex Setup

- Use `convex dev` for local development.
- Convex project name: `lifepulse`
- Auth: Clerk integration via Convex's Clerk provider (`@clerk/clerk-expo` + `convex/react-clerk`).
- Environment variables needed: `CONVEX_URL`, `CLERK_PUBLISHABLE_KEY`.

### 2.2 Expo Configuration

- Target the latest stable Expo-managed stack:
  - Expo: `55.0.9`
  - React: `19.2.0`
  - React Native: `0.83.2`
- Note: React Native `0.84.1` is newer overall, but stable Expo currently targets `0.83.2` in the managed workflow.
- Use Expo Router for file-based routing? **NO. Use React Navigation directly.** Create navigation manually with `@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack`.
- EAS Build for iOS/Android builds.
- App identifier: `com.lifepulse.app` (placeholder).

---

## 3. DATA MODEL (CONVEX SCHEMA)

### 3.1 Complete Schema Definition

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// ─── Field type union (used in multiple places) ───
const fieldTypeValidator = v.union(
  v.literal("number"),
  v.literal("duration"),
  v.literal("boolean"),
  v.literal("rating"),
  v.literal("text"),
  v.literal("counter"),
  v.literal("checklist"),
  v.literal("select"),
  v.literal("multi_select"),
  v.literal("time_of_day"),
  v.literal("photo"),
  v.literal("percentage"),
);

// ─── Goal operator union ───
const goalOperatorValidator = v.union(
  v.literal("gte"),        // ≥ (greater than or equal)
  v.literal("lte"),        // ≤ (less than or equal)
  v.literal("eq"),         // = (exact match)
  v.literal("truthy"),     // for booleans — did you do it?
  v.literal("between"),    // within a range (uses target as min, targetMax as max)
);

// ─── Cadence union ───
const cadenceValidator = v.union(
  v.literal("daily"),
  v.literal("weekly"),
);

export default defineSchema({

  // ═══════════════════════════════════════════════════════
  // USERS
  // ═══════════════════════════════════════════════════════
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    timezone: v.string(),                    // IANA timezone, e.g. "America/New_York"
    createdAt: v.string(),                   // ISO 8601
    settings: v.object({
      defaultView: cadenceValidator,          // "daily" or "weekly"
      weekStartDay: v.number(),              // 0=Sun, 1=Mon
      notificationsEnabled: v.boolean(),
      theme: v.union(v.literal("light"), v.literal("dark"), v.literal("system")),
      strictMode: v.boolean(),               // DEFAULT: true
    }),
  })
    .index("by_clerk_id", ["clerkId"]),

  // ═══════════════════════════════════════════════════════
  // MODULES (Templates / Configs)
  // A module defines a trackable life dimension.
  // ═══════════════════════════════════════════════════════
  modules: defineTable({
    userId: v.id("users"),
    name: v.string(),                        // "Fitness & Body"
    description: v.optional(v.string()),     // Short description
    icon: v.string(),                        // Emoji string, e.g. "💪"
    color: v.string(),                       // Hex color, e.g. "#4CAF50"
    weight: v.float64(),                     // Scoring weight 1.0 - 10.0
    isActive: v.boolean(),                   // Inactive modules don't show on dashboard
    isBuiltIn: v.boolean(),                  // Pre-seeded vs user-created
    sortOrder: v.number(),                   // Display order on dashboard
    createdAt: v.string(),                   // ISO 8601
    updatedAt: v.string(),                   // ISO 8601

    fields: v.array(v.object({
      id: v.string(),                        // Unique within module. Snake_case. e.g. "daily_steps"
      label: v.string(),                     // Display label. e.g. "Daily Steps"
      type: fieldTypeValidator,
      unit: v.optional(v.string()),          // "steps", "kcal", "min", "hrs", "lbs", "kg", "$", "%"
      options: v.optional(v.array(v.string())),  // For select, multi_select, checklist
      ratingMax: v.optional(v.number()),     // For rating type: 5 or 10
      placeholder: v.optional(v.string()),   // Placeholder text for text/number inputs
      required: v.boolean(),                 // Must be filled for "complete" day status
      sortOrder: v.number(),                 // Display order within module
    })),

    goals: v.array(v.object({
      id: v.string(),                        // Unique within module
      fieldId: v.string(),                   // References fields[].id
      cadence: cadenceValidator,
      operator: goalOperatorValidator,
      target: v.float64(),                   // Target value
      targetMax: v.optional(v.float64()),    // For "between" operator
      label: v.optional(v.string()),         // Override label, e.g. "Hit 10K steps"
    })),

    reminders: v.array(v.object({
      id: v.string(),                        // Unique within module
      time: v.string(),                      // "07:00" (24h HH:mm format)
      days: v.array(v.number()),             // 0=Sun..6=Sat. Empty array = every day.
      message: v.string(),                   // Notification body text
      enabled: v.boolean(),
    })),
  })
    .index("by_user", ["userId"])
    .index("by_user_active", ["userId", "isActive"]),

  // ═══════════════════════════════════════════════════════
  // ENTRIES (Daily Logs)
  // One document per module per date.
  // ═══════════════════════════════════════════════════════
  entries: defineTable({
    userId: v.id("users"),
    moduleId: v.id("modules"),
    date: v.string(),                        // "2026-03-28" (YYYY-MM-DD)
    values: v.array(v.object({
      fieldId: v.string(),                   // References module.fields[].id
      value: v.any(),                        // Type depends on field type. See Section 4.
    })),
    isComplete: v.boolean(),                 // All required fields filled
    completedAt: v.optional(v.string()),     // ISO timestamp of completion
    updatedAt: v.string(),                   // ISO timestamp of last edit
    lockedAt: v.optional(v.string()),        // If strict mode locked this entry
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_module_date", ["moduleId", "date"])
    .index("by_user_module_date", ["userId", "moduleId", "date"]),

  // ═══════════════════════════════════════════════════════
  // SCORES (Materialized / Pre-computed)
  // ═══════════════════════════════════════════════════════
  scores: defineTable({
    userId: v.id("users"),
    moduleId: v.optional(v.id("modules")),   // null/undefined = overall Life Score
    date: v.string(),                        // For daily: "2026-03-28". For weekly: week start date.
    period: cadenceValidator,
    score: v.float64(),                      // 0.0 - 100.0
    goalsMetCount: v.number(),               // Fully met (100%)
    goalsPartialCount: v.number(),           // Partially met (>0%, <100%)
    goalsTotalCount: v.number(),
    breakdown: v.optional(v.array(v.object({
      goalId: v.string(),
      fieldId: v.string(),
      goalMet: v.boolean(),                  // Fully met?
      percentage: v.float64(),               // 0-100, partial credit
      actual: v.float64(),
      target: v.float64(),
    }))),
  })
    .index("by_user_period_date", ["userId", "period", "date"])
    .index("by_user_module_period", ["userId", "moduleId", "period"])
    .index("by_user_module_date", ["userId", "moduleId", "date"]),

  // ═══════════════════════════════════════════════════════
  // STREAKS
  // ═══════════════════════════════════════════════════════
  streaks: defineTable({
    userId: v.id("users"),
    moduleId: v.id("modules"),
    currentStreak: v.number(),               // Consecutive days/periods with score >= 80%
    longestStreak: v.number(),
    lastActiveDate: v.string(),              // Last date that counted toward streak
    streakThreshold: v.float64(),            // Score % needed to maintain streak. Default: 80.0
  })
    .index("by_user", ["userId"])
    .index("by_user_module", ["userId", "moduleId"]),

  // ═══════════════════════════════════════════════════════
  // OFFLINE SYNC QUEUE (server-side record of synced entries)
  // Note: The actual queue lives on-device in AsyncStorage.
  // This table is for conflict resolution if needed.
  // ═══════════════════════════════════════════════════════
  syncLog: defineTable({
    userId: v.id("users"),
    entryId: v.id("entries"),
    deviceTimestamp: v.string(),             // When the entry was logged on device
    serverTimestamp: v.string(),             // When it was synced to Convex
    source: v.union(v.literal("online"), v.literal("offline_sync")),
  })
    .index("by_user", ["userId"]),
});
```

### 3.2 Value Storage by Field Type

This table defines what `value` contains in `entries.values[]` for each field type:

| Field Type      | `value` stored as         | Example                                    |
|-----------------|---------------------------|--------------------------------------------|
| `number`        | `number`                  | `8500`                                     |
| `duration`      | `number` (total minutes)  | `45` (meaning 45 minutes)                  |
| `boolean`       | `boolean`                 | `true`                                     |
| `rating`        | `number`                  | `7` (out of ratingMax)                     |
| `text`          | `string`                  | `"Romans 8:28 — God works all things..."`  |
| `counter`       | `number`                  | `6`                                        |
| `checklist`     | `string[]` (checked IDs)  | `["breakfast", "lunch"]`                   |
| `select`        | `string`                  | `"HIIT"`                                   |
| `multi_select`  | `string[]`                | `["chest", "triceps", "shoulders"]`        |
| `time_of_day`   | `string` ("HH:mm")       | `"06:30"` (woke up at 6:30 AM)            |
| `photo`         | `string` (Convex storage ID) | `"kg2abc..."` (Convex file reference)   |
| `percentage`    | `number` (0-100)          | `85`                                       |

---

## 4. FIELD TYPE SYSTEM (12 Types)

### 4.1 Complete Field Type Definitions

Each field type needs a **renderer** (input UI), a **display** (read-only UI), and a **goal evaluator** (for scoring).

#### 4.1.1 `number`
- **Input:** Numeric text input with optional unit suffix displayed.
- **Display:** Formatted number with unit. e.g. "8,500 steps"
- **Goal evaluation:** Compare number directly. Supports gte, lte, eq, between.
- **Config options:** `unit` (string), `placeholder` (string).

#### 4.1.2 `duration`
- **Input:** Two fields: hours (0-23) and minutes (0-59). Or a single "minutes" input with smart parsing (e.g., "1:30" → 90 min, "90" → 90 min).
- **Storage:** Total minutes as a number.
- **Display:** "1h 30m" or "45m"
- **Goal evaluation:** Compare total minutes. Supports gte, lte, between.
- **Config options:** `unit` should be "min" or "hrs" (display preference).

#### 4.1.3 `boolean`
- **Input:** Toggle switch or large tap-to-check button.
- **Display:** ✓ or ✗ with color (green/red).
- **Goal evaluation:** Only supports `truthy` operator. Met = true, not met = false. No partial credit.
- **Config options:** None extra.

#### 4.1.4 `rating`
- **Input:** Horizontal row of tappable circles/stars. Number selected = rating.
- **Display:** Filled circles/stars out of max.
- **Goal evaluation:** Compare number. Supports gte, lte, eq.
- **Config options:** `ratingMax` (5 or 10, default 5).

#### 4.1.5 `text`
- **Input:** Multi-line text input. Auto-expanding.
- **Display:** Text block, truncated with "show more" if long.
- **Goal evaluation:** `truthy` only — goal is "did you write something?" Met if string is non-empty.
- **Config options:** `placeholder` (string).

#### 4.1.6 `counter`
- **Input:** Large number display with "−" and "+" buttons. Tap + to increment, − to decrement. Minimum 0.
- **Display:** Number with optional unit.
- **Goal evaluation:** Compare number. Supports gte, lte, eq, between.
- **Config options:** `unit` (string).

#### 4.1.7 `checklist`
- **Input:** List of items (defined in `options`) with checkboxes. User checks off completed items.
- **Storage:** Array of checked option strings.
- **Display:** "3/5 completed" with list.
- **Goal evaluation:** Evaluates on count of checked items. e.g., goal: gte 4 → need 4+ items checked. Partial credit = checked/total.
- **Config options:** `options` (string array, required).

#### 4.1.8 `select`
- **Input:** Dropdown or horizontal chip selector. Single selection.
- **Display:** Selected option as chip/badge.
- **Goal evaluation:** Not typically used with goals (it's categorical). If used, `eq` operator checks for specific value.
- **Config options:** `options` (string array, required).

#### 4.1.9 `multi_select`
- **Input:** Chip selector allowing multiple selections. Tappable chips that toggle.
- **Storage:** Array of selected option strings.
- **Display:** Comma-separated chips.
- **Goal evaluation:** Count of selected items. Supports gte, lte.
- **Config options:** `options` (string array, required).

#### 4.1.10 `time_of_day`
- **Input:** Time picker (hours + minutes). 12h or 24h based on device locale.
- **Storage:** "HH:mm" string in 24h format.
- **Display:** Formatted time, e.g. "6:30 AM"
- **Goal evaluation:** For "wake up by" goals: `lte` means "at or before" target time. For "don't stay up past" goals: same logic. Convert to minutes-since-midnight for comparison. Partial credit: each minute over/under target reduces score proportionally (configurable window, default 30 min).
- **Config options:** None extra.

#### 4.1.11 `photo`
- **Input:** Camera button → opens camera or photo library. Uploads to Convex file storage. Shows thumbnail preview after upload.
- **Storage:** Convex storage ID string.
- **Display:** Thumbnail image, tappable to view full size.
- **Goal evaluation:** `truthy` only — did you take a photo? No partial credit.
- **Config options:** None extra.

#### 4.1.12 `percentage`
- **Input:** Slider (0-100) or numeric input with % suffix.
- **Display:** "85%" with optional color coding (red < 40, yellow 40-70, green > 70).
- **Goal evaluation:** Compare number. Supports gte, lte, eq, between.
- **Config options:** `unit` defaults to "%".

### 4.2 Field Renderer Component Architecture

```
FieldRenderer.tsx
  → Takes: field config (type, options, etc.) + current value + onChange callback
  → Dispatches to type-specific component:
     NumberField.tsx
     DurationField.tsx
     BooleanField.tsx
     RatingField.tsx
     TextField.tsx
     CounterField.tsx
     ChecklistField.tsx
     SelectField.tsx
     MultiSelectField.tsx
     TimeOfDayField.tsx
     PhotoField.tsx
     PercentageField.tsx
```

Each component is self-contained: handles its own input UI, validation, and value formatting.

---

## 5. MODULE SYSTEM

### 5.1 Module Lifecycle

```
Create → Configure (fields, goals, reminders) → Activate → Use (daily logging) → Modify → Deactivate/Delete
```

### 5.2 Module CRUD Operations

**Create Module:**
- User provides: name, icon (emoji picker), color (color picker), description (optional).
- Then adds fields one by one via the field builder.
- Then optionally adds goals and reminders.
- Weight defaults to 5.0 (user can adjust).
- isActive defaults to true.
- sortOrder = max(existing sortOrder) + 1.

**Edit Module:**
- All config is editable at any time.
- WARNING: If a field is deleted that has existing entries, those entry values become orphaned. Show a confirmation dialog: "This field has 47 days of logged data. Deleting it will hide that data from your history. Continue?"
- Renaming a field ID is not allowed (it's a key). Renaming the label is fine.
- Adding new fields to an existing module is always safe.

**Delete Module:**
- Soft delete preferred: set isActive = false, hide from UI.
- Hard delete: confirmation dialog → deletes module + all entries + scores + streaks for that module.

**Reorder Modules:**
- Drag-and-drop on the module manager screen.
- Updates sortOrder for affected modules.

### 5.3 Module Builder UI Flow

Step-by-step wizard:

```
Step 1: Basics
  - Module name (text input, required)
  - Icon (emoji picker)
  - Color (color picker, preset palette + custom hex)
  - Description (text input, optional)
  - Weight (slider 1-10, default 5)

Step 2: Fields
  - List of current fields (drag to reorder)
  - "Add Field" button → opens field editor:
    - Label (required)
    - Type (picker from 12 types)
    - Unit (conditional, shown for number/duration/counter/percentage)
    - Options (conditional, shown for select/multi_select/checklist — add/remove/reorder options)
    - Rating max (conditional, shown for rating — toggle between 5 and 10)
    - Placeholder text (optional)
    - Required toggle (default: false)
  - Each field shows a preview of how it will look

Step 3: Goals
  - "Add Goal" button → opens goal editor:
    - Select field (dropdown of fields that support goals)
    - Cadence: daily or weekly
    - Operator: depends on field type (show only valid operators)
    - Target value (number input)
    - Target max (only shown for "between" operator)
    - Label (optional override)
  - Show which fields don't have goals (informational, not required)

Step 4: Reminders
  - "Add Reminder" button → opens reminder editor:
    - Time (time picker)
    - Days (multi-select: Mon-Sun, or "Every day" shortcut)
    - Message (text, pre-filled with "Time to log {module name}")
    - Enabled toggle (default: true)

Step 5: Review & Save
  - Summary card showing everything configured
  - "Create Module" button
```

---

## 6. PRE-BUILT MODULES

These are created automatically on first sign-up via a seed function. User can modify or delete any of them.

### 6.1 Fitness & Body

```json
{
  "name": "Fitness & Body",
  "icon": "💪",
  "color": "#4CAF50",
  "weight": 8.0,
  "description": "Track workouts, steps, nutrition, and body metrics",
  "fields": [
    {
      "id": "workout_completed",
      "label": "Workout Completed",
      "type": "boolean",
      "required": false,
      "sortOrder": 1
    },
    {
      "id": "workout_type",
      "label": "Workout Type",
      "type": "select",
      "options": ["Run", "Lift", "HIIT", "Swim", "Cycling", "Yoga", "Sports", "Walk", "Other"],
      "required": false,
      "sortOrder": 2
    },
    {
      "id": "workout_duration",
      "label": "Workout Duration",
      "type": "duration",
      "unit": "min",
      "required": false,
      "sortOrder": 3
    },
    {
      "id": "workout_intensity",
      "label": "Workout Intensity",
      "type": "rating",
      "ratingMax": 10,
      "required": false,
      "sortOrder": 4
    },
    {
      "id": "daily_steps",
      "label": "Daily Steps",
      "type": "number",
      "unit": "steps",
      "placeholder": "e.g. 8500",
      "required": true,
      "sortOrder": 5
    },
    {
      "id": "calorie_intake",
      "label": "Calorie Intake",
      "type": "number",
      "unit": "kcal",
      "placeholder": "e.g. 2200",
      "required": true,
      "sortOrder": 6
    },
    {
      "id": "protein_intake",
      "label": "Protein Intake",
      "type": "number",
      "unit": "g",
      "placeholder": "e.g. 150",
      "required": false,
      "sortOrder": 7
    },
    {
      "id": "water_intake",
      "label": "Water Glasses",
      "type": "counter",
      "unit": "glasses",
      "required": false,
      "sortOrder": 8
    },
    {
      "id": "weight",
      "label": "Body Weight",
      "type": "number",
      "unit": "lbs",
      "placeholder": "e.g. 180",
      "required": false,
      "sortOrder": 9
    },
    {
      "id": "meals_logged",
      "label": "Meals Logged",
      "type": "checklist",
      "options": ["Breakfast", "Lunch", "Dinner", "Snacks"],
      "required": false,
      "sortOrder": 10
    },
    {
      "id": "progress_photo",
      "label": "Progress Photo",
      "type": "photo",
      "required": false,
      "sortOrder": 11
    }
  ],
  "goals": [
    { "id": "g_workout", "fieldId": "workout_completed", "cadence": "daily", "operator": "truthy", "target": 1 },
    { "id": "g_workout_dur", "fieldId": "workout_duration", "cadence": "daily", "operator": "gte", "target": 45 },
    { "id": "g_steps", "fieldId": "daily_steps", "cadence": "daily", "operator": "gte", "target": 10000 },
    { "id": "g_calories", "fieldId": "calorie_intake", "cadence": "daily", "operator": "lte", "target": 2200 },
    { "id": "g_protein", "fieldId": "protein_intake", "cadence": "daily", "operator": "gte", "target": 150 },
    { "id": "g_water", "fieldId": "water_intake", "cadence": "daily", "operator": "gte", "target": 8 }
  ],
  "reminders": [
    { "id": "r_morning", "time": "07:00", "days": [], "message": "Good morning! Log your weight and get moving 💪", "enabled": true },
    { "id": "r_evening", "time": "20:00", "days": [], "message": "Log today's meals, workout, and steps before bed 🏃", "enabled": true }
  ]
}
```

### 6.2 Knowledge & Skills

```json
{
  "name": "Knowledge & Skills",
  "icon": "📚",
  "color": "#2196F3",
  "weight": 7.0,
  "description": "Track learning hours, study topics, and skill development",
  "fields": [
    {
      "id": "study_time",
      "label": "Study / Learning Time",
      "type": "duration",
      "unit": "min",
      "required": true,
      "sortOrder": 1
    },
    {
      "id": "topic_area",
      "label": "Topic / Skill Area",
      "type": "select",
      "options": ["System Design", "DSA / LeetCode", "New Language", "Reading", "Career Skills", "Side Project", "Course", "Other"],
      "required": false,
      "sortOrder": 2
    },
    {
      "id": "specific_topics",
      "label": "Specific Topics Covered",
      "type": "multi_select",
      "options": ["Java", "Scala", "Go", "TypeScript", "React", "Distributed Systems", "Databases", "Algorithms", "Architecture", "DevOps", "AI/ML", "Other"],
      "required": false,
      "sortOrder": 3
    },
    {
      "id": "what_learned",
      "label": "What I Learned",
      "type": "text",
      "placeholder": "Key takeaways from today's study session...",
      "required": false,
      "sortOrder": 4
    },
    {
      "id": "resource",
      "label": "Book / Course / Resource",
      "type": "text",
      "placeholder": "e.g. Designing Data-Intensive Applications Ch. 5",
      "required": false,
      "sortOrder": 5
    },
    {
      "id": "confidence_level",
      "label": "Confidence in Material",
      "type": "rating",
      "ratingMax": 5,
      "required": false,
      "sortOrder": 6
    },
    {
      "id": "problems_solved",
      "label": "Problems / Exercises Solved",
      "type": "counter",
      "unit": "problems",
      "required": false,
      "sortOrder": 7
    }
  ],
  "goals": [
    { "id": "g_study_daily", "fieldId": "study_time", "cadence": "daily", "operator": "gte", "target": 60, "label": "Study at least 1 hour" },
    { "id": "g_problems", "fieldId": "problems_solved", "cadence": "daily", "operator": "gte", "target": 2, "label": "Solve 2+ problems" },
    { "id": "g_notes", "fieldId": "what_learned", "cadence": "daily", "operator": "truthy", "target": 1, "label": "Write learning notes" }
  ],
  "reminders": [
    { "id": "r_study", "time": "18:00", "days": [], "message": "Time to invest in yourself — what are you learning today? 📚", "enabled": true }
  ]
}
```

### 6.3 Spiritual Life

```json
{
  "name": "Spiritual Life",
  "icon": "🙏",
  "color": "#9C27B0",
  "weight": 9.0,
  "description": "Track prayer, Bible study, and your walk with God",
  "fields": [
    {
      "id": "prayed",
      "label": "Prayed Today",
      "type": "boolean",
      "required": true,
      "sortOrder": 1
    },
    {
      "id": "prayer_duration",
      "label": "Prayer Duration",
      "type": "duration",
      "unit": "min",
      "required": false,
      "sortOrder": 2
    },
    {
      "id": "prayer_quality",
      "label": "Prayer Quality (Focused?)",
      "type": "rating",
      "ratingMax": 5,
      "required": false,
      "sortOrder": 3
    },
    {
      "id": "bible_reading",
      "label": "Read the Bible",
      "type": "boolean",
      "required": true,
      "sortOrder": 4
    },
    {
      "id": "verse_studied",
      "label": "Verse / Passage Studied",
      "type": "text",
      "placeholder": "e.g. Romans 8:28 — And we know that...",
      "required": false,
      "sortOrder": 5
    },
    {
      "id": "reflection",
      "label": "Reflection / Journal",
      "type": "text",
      "placeholder": "What spoke to you today? What is God teaching you?",
      "required": false,
      "sortOrder": 6
    },
    {
      "id": "church_attendance",
      "label": "Attended Church",
      "type": "boolean",
      "required": false,
      "sortOrder": 7
    },
    {
      "id": "prayer_types",
      "label": "Prayer Focus",
      "type": "multi_select",
      "options": ["Praise", "Thanksgiving", "Confession", "Intercession", "Petition", "Listening"],
      "required": false,
      "sortOrder": 8
    },
    {
      "id": "gratitude",
      "label": "Gratitude Note",
      "type": "text",
      "placeholder": "What are you thankful for today?",
      "required": false,
      "sortOrder": 9
    },
    {
      "id": "wake_up_time",
      "label": "Wake-up Time",
      "type": "time_of_day",
      "required": false,
      "sortOrder": 10
    }
  ],
  "goals": [
    { "id": "g_prayer", "fieldId": "prayed", "cadence": "daily", "operator": "truthy", "target": 1 },
    { "id": "g_prayer_dur", "fieldId": "prayer_duration", "cadence": "daily", "operator": "gte", "target": 15, "label": "Pray 15+ minutes" },
    { "id": "g_bible", "fieldId": "bible_reading", "cadence": "daily", "operator": "truthy", "target": 1 },
    { "id": "g_journal", "fieldId": "reflection", "cadence": "daily", "operator": "truthy", "target": 1, "label": "Write a reflection" },
    { "id": "g_church", "fieldId": "church_attendance", "cadence": "weekly", "operator": "truthy", "target": 1 },
    { "id": "g_wakeup", "fieldId": "wake_up_time", "cadence": "daily", "operator": "lte", "target": 390, "label": "Wake up by 6:30 AM" }
  ],
  "reminders": [
    { "id": "r_morning_prayer", "time": "06:00", "days": [], "message": "Start the day with God — time for prayer 🙏", "enabled": true },
    { "id": "r_evening_reflect", "time": "21:00", "days": [], "message": "Evening reflection — what verse spoke to you today?", "enabled": true },
    { "id": "r_church", "time": "08:00", "days": [0], "message": "It's Sunday — don't forget church! ⛪", "enabled": true }
  ]
}
```

---

## 7. SCORING & GOALS ENGINE

### 7.1 Partial Credit Formula

For each goal, compute a **goal percentage** (0-100):

```typescript
function computeGoalPercentage(goal: Goal, actual: number): number {
  switch (goal.operator) {
    case "truthy":
      // Boolean: all or nothing
      return actual ? 100 : 0;

    case "gte":
      // Greater than or equal. Partial credit = actual/target, capped at 100.
      if (actual >= goal.target) return 100;
      if (goal.target === 0) return 100;
      return Math.max(0, (actual / goal.target) * 100);

    case "lte":
      // Less than or equal. Partial credit inverted.
      // e.g., calorie goal ≤ 2200. Ate 2500 → 300 over.
      if (actual <= goal.target) return 100;
      // Over by how much? Linear penalty up to 2x target.
      const overBy = actual - goal.target;
      const penalty = (overBy / goal.target) * 100;
      return Math.max(0, 100 - penalty);

    case "eq":
      // Exact match. Partial credit based on proximity.
      if (actual === goal.target) return 100;
      const diff = Math.abs(actual - goal.target);
      const tolerance = goal.target * 0.1; // 10% tolerance for full credit
      if (diff <= tolerance) return 100;
      return Math.max(0, 100 - (diff / goal.target) * 100);

    case "between":
      // Within range. Full credit if between target and targetMax.
      if (actual >= goal.target && actual <= (goal.targetMax ?? goal.target)) return 100;
      if (actual < goal.target) {
        return Math.max(0, (actual / goal.target) * 100);
      }
      // Above max
      const over = actual - (goal.targetMax ?? goal.target);
      const max = goal.targetMax ?? goal.target;
      return Math.max(0, 100 - (over / max) * 100);
  }
}
```

### 7.2 time_of_day Goal Evaluation

For time-based goals, convert "HH:mm" to minutes since midnight, then evaluate:

```typescript
function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// Example: Wake-up goal ≤ 6:30 AM (390 minutes)
// Actual: 6:15 AM (375 min) → 100% (at or before target)
// Actual: 7:00 AM (420 min) → partial credit. 30 min late.
// Penalty window: 60 minutes (configurable). Each minute late = 100/60 = 1.67% penalty.
// 30 min late → 100 - (30/60)*100 = 50%
```

### 7.3 Module Score

```typescript
function computeModuleScore(goals: GoalResult[]): number {
  if (goals.length === 0) return 100; // No goals = always passing
  const sum = goals.reduce((acc, g) => acc + g.percentage, 0);
  return sum / goals.length;
}
```

### 7.4 Overall Life Score

```typescript
function computeLifeScore(modules: { score: number; weight: number }[]): number {
  const activeModules = modules.filter(m => m.weight > 0);
  if (activeModules.length === 0) return 0;
  const weightedSum = activeModules.reduce((acc, m) => acc + m.score * m.weight, 0);
  const totalWeight = activeModules.reduce((acc, m) => acc + m.weight, 0);
  return weightedSum / totalWeight;
}
```

### 7.5 Weekly Scores

Weekly module score = average of the 7 daily scores for that module in the week.
Weekly Life Score = weighted average of weekly module scores.

Week boundaries are determined by user's `weekStartDay` setting.

### 7.6 Score Recomputation Trigger

Scores are recomputed:
1. **On entry upsert** — immediately after saving/updating an entry, recompute that module's daily score and the overall daily Life Score.
2. **Via Convex cron** — nightly job at 3:00 AM user-local-time to:
   - Lock entries older than yesterday (if Strict Mode is on).
   - Compute weekly rollup scores for the previous day's week.
   - Update streaks.

---

## 8. NOTIFICATION SYSTEM

### 8.1 Implementation with expo-notifications

```typescript
// lib/notifications.ts

import * as Notifications from 'expo-notifications';

interface ReminderConfig {
  id: string;
  moduleId: string;
  moduleName: string;
  time: string;        // "HH:mm"
  days: number[];      // 0-6, empty = daily
  message: string;
  enabled: boolean;
}

// Schedule all reminders for a module
async function scheduleModuleReminders(reminders: ReminderConfig[]): Promise<void> {
  for (const reminder of reminders) {
    if (!reminder.enabled) {
      await cancelReminder(reminder.id);
      continue;
    }

    const [hours, minutes] = reminder.time.split(":").map(Number);
    const daysToSchedule = reminder.days.length === 0
      ? [0, 1, 2, 3, 4, 5, 6]  // Every day
      : reminder.days;

    for (const day of daysToSchedule) {
      const notificationId = `${reminder.id}_day${day}`;
      await Notifications.scheduleNotificationAsync({
        identifier: notificationId,
        content: {
          title: reminder.moduleName,
          body: reminder.message,
          data: { moduleId: reminder.moduleId, action: "log" },
          sound: true,
        },
        trigger: {
          type: 'weekly',
          weekday: day + 1, // expo uses 1=Sun, 2=Mon...
          hour: hours,
          minute: minutes,
          repeats: true,
        },
      });
    }
  }
}

// Cancel all notifications for a reminder
async function cancelReminder(reminderId: string): Promise<void> {
  for (let day = 0; day < 7; day++) {
    await Notifications.cancelScheduledNotificationAsync(`${reminderId}_day${day}`);
  }
}

// Full sync: cancel all, re-schedule all from current config
async function syncAllReminders(allModuleReminders: ReminderConfig[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const reminder of allModuleReminders) {
    await scheduleModuleReminders([reminder]);
  }
}
```

### 8.2 Notification Deep Linking

When user taps a notification:
1. App opens (or comes to foreground).
2. Read `data.moduleId` from notification payload.
3. Navigate to Log screen with that module pre-selected and today's date.

### 8.3 Permission Handling

On first app launch, request notification permissions. If denied, show a banner in Settings explaining why notifications are useful with a button to open system settings.

### 8.4 Sync Strategy

- On every app open: fetch all module reminders from Convex, diff against currently scheduled notifications, update as needed.
- On module config change: immediately re-sync that module's reminders.

---

## 9. OFFLINE SUPPORT

### 9.1 Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────┐
│  Entry Form  │────▶│  Offline Queue   │────▶│  Convex  │
│   (UI)       │     │  (AsyncStorage)  │     │  (Cloud) │
└─────────────┘     └──────────────────┘     └──────────┘
                          │                        │
                          │   On connectivity      │
                          │   restored, drain      │
                          └────────────────────────┘
```

### 9.2 Queue Structure

```typescript
// Stored in AsyncStorage under key "lifepulse_offline_queue"
interface OfflineQueueItem {
  id: string;                    // UUID, generated on device
  type: "entry_upsert";
  payload: {
    moduleId: string;            // Convex ID as string
    date: string;                // "YYYY-MM-DD"
    values: Array<{ fieldId: string; value: any }>;
  };
  createdAt: string;             // ISO timestamp
  retryCount: number;
  status: "pending" | "syncing" | "failed";
}
```

### 9.3 Flow

1. User submits an entry.
2. Check connectivity (NetInfo).
3. **If online:** Call Convex mutation directly. On success, done.
4. **If offline:**
   a. Save entry to AsyncStorage queue.
   b. Show optimistic UI (entry appears as logged with a "pending sync" indicator — small cloud icon with a slash).
   c. Register a background sync task.
5. When connectivity returns:
   a. Drain queue in order (FIFO).
   b. For each item, call Convex mutation.
   c. On success, remove from queue, update UI.
   d. On failure (conflict), increment retryCount. After 3 retries, mark as "failed" and show user a notification.

### 9.4 Conflict Resolution

If the same module+date entry was modified both offline and online (unlikely for single-user but possible across devices):
- **Last-write-wins** — the synced entry overwrites the server entry if the device timestamp is newer.
- Record the sync in `syncLog` table for auditing.

### 9.5 Offline Read

Convex queries won't work offline. For critical reads (today's dashboard), cache the last known state in AsyncStorage:
- Key: `lifepulse_cache_dashboard`
- Updated every time the dashboard query returns data.
- Show cached data with a "Last updated X minutes ago" indicator when offline.

---

## 10. CONFIG IMPORT / EXPORT

### 10.1 Export Format

Module configs export as a `.lifepulse.json` file (or just `.json`). The format is a self-contained module definition:

```json
{
  "lifepulse_version": "1.0",
  "type": "module_config",
  "exportedAt": "2026-03-28T15:30:00Z",
  "module": {
    "name": "Financial Discipline",
    "icon": "💰",
    "color": "#FF9800",
    "weight": 6.0,
    "description": "Track spending, saving, and financial awareness",
    "fields": [ ... ],
    "goals": [ ... ],
    "reminders": [ ... ]
  }
}
```

Note: No user-specific IDs (userId, Convex doc IDs) in the export. IDs for fields, goals, and reminders use the string `id` field which is portable.

### 10.2 Multi-Module Export

For exporting all modules at once (backup or sharing full setup):

```json
{
  "lifepulse_version": "1.0",
  "type": "module_bundle",
  "exportedAt": "2026-03-28T15:30:00Z",
  "modules": [
    { ... },
    { ... },
    { ... }
  ]
}
```

### 10.3 Export Flow

1. User goes to Settings → Module Manager → selects a module → "Export Config".
2. Or: Settings → Module Manager → "Export All".
3. App serializes module config to JSON (stripping user-specific Convex IDs).
4. Uses `expo-sharing` to open the system share sheet, or `expo-file-system` to save to device.
5. File is named: `{module_name_snake_case}.lifepulse.json` or `lifepulse_all_modules.json`.

### 10.4 Import Flow

1. User goes to Settings → Module Manager → "Import Config".
2. `expo-document-picker` opens file picker filtered to `.json` files.
3. App reads and validates the JSON against expected schema (zod validation).
4. **Validation checks:**
   - `lifepulse_version` is compatible.
   - `type` is "module_config" or "module_bundle".
   - All required fields present.
   - Field types are valid enum values.
   - Goal fieldIds reference existing field IDs in the config.
   - No duplicate field/goal/reminder IDs within a module.
5. If valid: show a preview screen with module name, fields, goals, reminders listed.
6. If a module with the same name already exists, offer: "Replace existing" or "Import as copy" (appends " (imported)" to name).
7. User confirms → Convex mutation creates the module for the current user.
8. Reminders are synced to local notifications.

### 10.5 Sharing Config

A user can export a config and send the JSON file via any sharing mechanism (AirDrop, email, messaging). The receiving user imports it through the import flow. No server-side sharing infrastructure needed for v1.

---

## 11. STRICT MODE

### 11.1 Behavior

When Strict Mode is **ON** (default):
- Entries can only be created or edited for **today** and **yesterday** (24-hour grace period).
- Entries older than yesterday are **locked** — displayed as read-only with a 🔒 icon.
- The `lockedAt` timestamp is set by the nightly Convex cron job.
- Missed days show as empty/0% with no ability to backfill.

When Strict Mode is **OFF:**
- Entries can be created or edited for any date (past or future).
- No locking.

### 11.2 Toggle Warning

When user attempts to turn Strict Mode OFF in Settings:

**Red warning modal:**
```
⚠️ Turn Off Strict Mode?

Strict Mode keeps your data honest by preventing retroactive edits.
Turning it off means you can edit past entries, which reduces accountability.

This is the accountability feature. Are you sure you want to weaken it?

[Keep Strict Mode ON]  (primary button, green)
[Turn Off]             (secondary button, red outline)
```

When turning it back ON: no warning needed, just a success toast: "Strict Mode enabled ✓"

### 11.3 Visual Indicators

- Locked entries: 🔒 icon + slightly dimmed card + "Locked" badge.
- If user taps a locked entry: toast message "This entry is locked. Strict Mode prevents editing past entries."
- On the Log screen date picker: dates before yesterday show a lock icon if Strict Mode is on.

---

## 12. SCREEN-BY-SCREEN REQUIREMENTS

### 12.1 Auth Screens

**Sign In:**
- Email + password fields.
- "Sign in with Google" button.
- "Sign in with Apple" button (iOS only).
- "Don't have an account? Sign Up" link.
- Uses Clerk's `useSignIn` hook.

**Sign Up:**
- Name, email, password fields.
- Same social buttons.
- On successful sign-up → trigger seed function (create pre-built modules) → navigate to Dashboard.

### 12.2 Dashboard (Home Tab)

The primary screen. Shows your life at a glance.

**Layout (top to bottom):**

1. **Header:** "Good morning, {name}" (time-aware greeting) + date.

2. **Life Score Card:**
   - Large circular progress indicator showing overall Life Score (0-100).
   - Color: red (0-39), yellow (40-69), green (70-100).
   - Below: "↑ 5 pts from yesterday" or "↓ 3 pts" trend indicator.
   - Tappable → navigates to Trends tab.

3. **Daily / Weekly Toggle:**
   - Segmented control: "Today" | "This Week"
   - Switches module cards between daily and weekly view.

4. **Module Cards (scrollable list):**
   Each module gets a card showing:
   - Icon + Name + color accent.
   - Score percentage with circular mini-progress ring.
   - Streak badge: "🔥 14 days" (if streak > 0).
   - Quick-log shortcuts: For boolean fields, show inline toggles right on the card.
   - Goal summary: "4/6 goals met" with a mini progress bar.
   - Tappable → navigates to Module Detail screen.
   - "Log" button → navigates to Log screen with this module pre-selected.

5. **Incomplete Today Banner** (conditional):
   - If any required fields are unfilled for today: "You haven't logged [Fitness] today — tap to log."
   - Shows only for modules with unfilled required fields.

### 12.3 Log Screen (Log Tab)

The data entry workhorse.

**Layout:**

1. **Date Selector:**
   - Horizontally scrollable week view (Mon-Sun) with today highlighted.
   - Tap a date to switch. Swipe to go to adjacent weeks.
   - If Strict Mode is on, dates before yesterday show 🔒 and are not selectable.
   - "Today" button to snap back.

2. **Module Sections:**
   - Each active module is an expandable accordion section.
   - Section header: icon + name + completion status ("3/8 fields logged").
   - Expanded: all fields rendered via `FieldRenderer`, in sortOrder.
   - Each field shows its current value (or empty state).
   - Changes auto-save with debounce (500ms after last keystroke for text, immediate for toggles/selects).
   - After saving, score recomputes and updates in real-time (Convex reactivity).

3. **Save Indicator:**
   - Small status indicator: "Saved ✓", "Saving...", "Offline — will sync later ☁️✕"

4. **Daily Summary (bottom of screen):**
   - After logging, show today's Life Score and per-module scores as a compact summary.

### 12.4 Trends / Analytics Screen (Trends Tab)

**Layout:**

1. **Period Selector:** "Week" | "Month" | "3 Months" | "Year"

2. **Life Score Trend:**
   - Line chart showing daily Life Score over selected period.
   - X-axis: dates. Y-axis: 0-100.
   - Tap a data point to see breakdown for that day.

3. **Module Score Trends:**
   - One mini line chart per active module.
   - Horizontal scrollable cards or vertical list.
   - Each card: module name + sparkline + current score + trend arrow.

4. **Streaks Overview:**
   - List of all modules with their current and longest streaks.
   - "🔥 Spiritual Life: 14 days (longest: 21 days)"

5. **Field-Level Drill-Down:**
   - Tap a module trend card → shows individual field trends.
   - e.g., "Daily Steps" over the last month as a bar chart.
   - "Body Weight" over time as a line chart.
   - Only available for numeric, duration, counter, percentage, rating fields.

### 12.5 Settings Screen (Settings Tab)

**Sections:**

1. **Profile & Account**
   - Name (editable)
   - Email (read-only, from Clerk)
   - Timezone (auto-detected, manually overridable)
   - Sign Out button

2. **Preferences**
   - Default View: Daily / Weekly (segmented control)
   - Week Starts On: Sunday / Monday (picker)
   - Theme: Light / Dark / System (segmented control)

3. **Accountability**
   - Strict Mode toggle (ON/OFF with red warning modal when turning off — see Section 11.2)
   - Streak Threshold: slider, default 80%. "Your streak continues if your daily score is at or above this percentage."

4. **Notifications**
   - Master toggle: Enable/Disable all notifications.
   - Per-module reminder list (links to module config).

5. **Module Manager**
   - List of all modules (active and inactive) with drag-to-reorder.
   - Each module: name, icon, active toggle, "Edit" button, "Export" button.
   - "Create New Module" button → Module Builder wizard.
   - "Import Config" button → file picker import flow.
   - "Export All Modules" button.

6. **Data**
   - "Export All Data" (v1.1 — grayed out with "Coming Soon" label).
   - "Delete All Data" (red, with double confirmation).

7. **About**
   - Version number.
   - "Built with ❤️ and discipline."

### 12.6 Module Detail Screen (Push from Dashboard)

Shows deep detail for one module.

**Layout:**

1. **Header:** Module icon + name + color.
2. **Score Ring:** Large circular progress for current period (daily or weekly).
3. **Goal Progress:** List of all goals with progress bars.
   - Each goal: label, actual vs target, percentage, met/partial/missed icon.
4. **Streak Info:** Current streak, longest streak, streak calendar (green/red dots for each day).
5. **Recent Entries:** Last 7 days of entries, each showing filled/unfilled status.
6. **Quick Actions:**
   - "Log Today" button.
   - "Edit Module" button.

### 12.7 Module Builder Screen (Push from Settings)

The step-by-step wizard described in Section 5.3.
Implementation: Multi-step form using React Navigation stack within the builder. Each step is a screen. "Back" goes to previous step. "Next" validates and advances. Final step saves.

---

## 13. NAVIGATION STRUCTURE

```typescript
// React Navigation Structure

RootNavigator (Stack)
├── AuthNavigator (Stack) — shown when not authenticated
│   ├── SignIn
│   └── SignUp
│
└── MainNavigator (Bottom Tabs) — shown when authenticated
    ├── DashboardTab (Stack)
    │   ├── Dashboard (screen)
    │   └── ModuleDetail (screen, params: { moduleId })
    │
    ├── LogTab (Stack)
    │   └── Log (screen, params?: { moduleId?, date? })
    │
    ├── TrendsTab (Stack)
    │   ├── Trends (screen)
    │   └── FieldTrend (screen, params: { moduleId, fieldId })
    │
    └── SettingsTab (Stack)
        ├── Settings (screen)
        ├── ModuleManager (screen)
        ├── ModuleBuilder (Stack)  ← nested stack for wizard steps
        │   ├── ModuleBuilderBasics
        │   ├── ModuleBuilderFields
        │   ├── ModuleBuilderGoals
        │   ├── ModuleBuilderReminders
        │   └── ModuleBuilderReview
        ├── ModuleEditor (same as builder but pre-filled, params: { moduleId })
        └── ImportPreview (screen, params: { configJson })
```

**Tab bar icons and labels:**
- Dashboard: Home icon, "Home"
- Log: Plus-circle icon, "Log"
- Trends: TrendingUp icon, "Trends"
- Settings: Settings/gear icon, "Settings"

**Deep linking from notifications:**
- Notification with `moduleId` → `Log` screen with `moduleId` param.

---

## 14. CONVEX FUNCTIONS SPECIFICATION

### 14.1 Mutations

```
modules:create(args: ModuleConfig) → Id<"modules">
  - Validates config with zod.
  - Sets userId from auth context.
  - Sets createdAt, updatedAt to now.
  - Creates corresponding streak document.

modules:update(args: { moduleId, updates: Partial<ModuleConfig> }) → void
  - Validates updates.
  - Sets updatedAt to now.
  - Does NOT delete entries if fields are removed (orphaned values remain but are ignored).

modules:delete(args: { moduleId }) → void
  - Deletes module document.
  - Deletes all entries for this module.
  - Deletes all scores for this module.
  - Deletes streak for this module.

modules:reorder(args: { orderedIds: Id<"modules">[] }) → void
  - Updates sortOrder for each module based on array position.

modules:toggleActive(args: { moduleId, isActive: boolean }) → void
  - Updates isActive field.

entries:upsert(args: { moduleId, date, values }) → Id<"entries">
  - If entry exists for this user+module+date: update values and updatedAt.
  - If not: create new entry.
  - Check strict mode: if on and date < yesterday, throw error "Entry is locked".
  - Compute isComplete: check if all required fields have values.
  - After write: call internal scores:computeDaily and scores:computeOverall.

entries:quickLog(args: { moduleId, date, fieldId, value }) → void
  - Upserts a single field value within an entry (for quick toggles from dashboard).
  - Same strict mode check.
  - Same score recomputation trigger.

scores:computeDaily(args: { userId, moduleId, date }) → void
  - Internal mutation (not callable from client).
  - Fetches entry for module+date.
  - Fetches module config (goals).
  - Computes goal percentages using partial credit formula.
  - Upserts score document.
  - Calls scores:computeOverallDaily.

scores:computeOverallDaily(args: { userId, date }) → void
  - Internal mutation.
  - Fetches all module daily scores for this date.
  - Fetches all active modules (for weights).
  - Computes weighted Life Score.
  - Upserts overall score document (moduleId = undefined).
  - Calls streaks:update for affected module.

scores:computeWeekly(args: { userId, moduleId, weekStartDate }) → void
  - Internal mutation, called by cron.
  - Averages 7 daily scores for the week.
  - Upserts weekly score document.

streaks:update(args: { userId, moduleId, date }) → void
  - Internal mutation.
  - Fetches today's module score.
  - Fetches streak document.
  - If score >= streakThreshold AND lastActiveDate was yesterday (or this is the first day):
    - Increment currentStreak.
    - Update longestStreak if needed.
    - Set lastActiveDate = date.
  - Else if date > lastActiveDate + 1 day:
    - Reset currentStreak to 0 or 1 (depending on today's score).

users:createOrGet(args: { clerkId, name, email }) → Id<"users">
  - If user with clerkId exists, return existing.
  - Else create new user with default settings.

users:updateSettings(args: { settings: Partial<UserSettings> }) → void
  - Merge partial settings update.

seed:initializeDefaultModules(args: { userId }) → void
  - Creates the 3 pre-built modules for a new user.
  - Called after user creation.
```

### 14.2 Queries

```
dashboard:getToday(args: {}) → DashboardData
  - Returns: { lifeScore, modules: [{ module, todayEntry, todayScore, streak }] }
  - Auth-scoped to current user.
  - Fetches today's date based on user's timezone.

dashboard:getWeek(args: { weekStartDate? }) → WeeklyDashboardData
  - Returns: { weeklyLifeScore, modules: [{ module, weeklyScore, dailyScores[7], streak }] }

entries:getForDate(args: { date }) → EntryData[]
  - Returns all entries (one per active module) for a specific date.
  - Includes module config alongside entry values for rendering.

entries:getForModuleRange(args: { moduleId, startDate, endDate }) → EntryData[]
  - Returns entries for a module over a date range (for trends).

scores:getModuleTrend(args: { moduleId, period, startDate, endDate }) → ScorePoint[]
  - Returns array of { date, score } for charting.

scores:getLifeScoreTrend(args: { period, startDate, endDate }) → ScorePoint[]
  - Returns overall Life Score trend.

scores:getFieldTrend(args: { moduleId, fieldId, startDate, endDate }) → FieldPoint[]
  - Extracts a single field's values from entries over time.
  - Only for numeric-compatible field types.

modules:getAll(args: {}) → Module[]
  - Returns all modules for current user, ordered by sortOrder.

modules:getActive(args: {}) → Module[]
  - Returns only active modules.

modules:getById(args: { moduleId }) → Module
  - Returns single module with full config.

streaks:getAll(args: {}) → Streak[]
  - Returns all streak documents for current user.

users:getCurrent(args: {}) → User
  - Returns current user document.
```

### 14.3 Cron Jobs

```typescript
// convex/crons.ts
import { cronJobs } from "convex/server";

const crons = cronJobs();

// Run at 3:00 AM UTC daily.
// In practice, this should be aware of user timezones.
// For single-user MVP, hardcode to user's timezone.
crons.daily(
  "nightly maintenance",
  { hourUTC: 8, minuteUTC: 0 },  // 3 AM EST = 8 AM UTC
  async (ctx) => {
    // 1. Lock entries older than yesterday (if strict mode on)
    // 2. Compute weekly scores if it's the start of a new week
    // 3. Update all streaks
    // 4. Clean up old sync log entries (> 30 days)
  }
);

export default crons;
```

---

## 15. PROJECT STRUCTURE

```
lifepulse/
│
├── app.json                          # Expo config
├── package.json
├── tsconfig.json
├── babel.config.js
├── tamagui.config.ts                 # Tamagui theme config
│
├── App.tsx                           # Entry point: providers, navigation
│
├── src/
│   ├── navigation/
│   │   ├── RootNavigator.tsx         # Auth check → AuthNav or MainNav
│   │   ├── AuthNavigator.tsx         # SignIn, SignUp
│   │   ├── MainTabNavigator.tsx      # Bottom tabs
│   │   ├── DashboardStack.tsx
│   │   ├── LogStack.tsx
│   │   ├── TrendsStack.tsx
│   │   ├── SettingsStack.tsx
│   │   └── linking.ts                # Deep link config
│   │
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── SignInScreen.tsx
│   │   │   └── SignUpScreen.tsx
│   │   ├── dashboard/
│   │   │   ├── DashboardScreen.tsx
│   │   │   └── ModuleDetailScreen.tsx
│   │   ├── log/
│   │   │   └── LogScreen.tsx
│   │   ├── trends/
│   │   │   ├── TrendsScreen.tsx
│   │   │   └── FieldTrendScreen.tsx
│   │   └── settings/
│   │       ├── SettingsScreen.tsx
│   │       ├── ModuleManagerScreen.tsx
│   │       ├── ImportPreviewScreen.tsx
│   │       └── module-builder/
│   │           ├── ModuleBuilderBasicsScreen.tsx
│   │           ├── ModuleBuilderFieldsScreen.tsx
│   │           ├── ModuleBuilderGoalsScreen.tsx
│   │           ├── ModuleBuilderRemindersScreen.tsx
│   │           └── ModuleBuilderReviewScreen.tsx
│   │
│   ├── components/
│   │   ├── fields/                   # One component per field type
│   │   │   ├── FieldRenderer.tsx     # Type dispatcher
│   │   │   ├── NumberField.tsx
│   │   │   ├── DurationField.tsx
│   │   │   ├── BooleanField.tsx
│   │   │   ├── RatingField.tsx
│   │   │   ├── TextField.tsx
│   │   │   ├── CounterField.tsx
│   │   │   ├── ChecklistField.tsx
│   │   │   ├── SelectField.tsx
│   │   │   ├── MultiSelectField.tsx
│   │   │   ├── TimeOfDayField.tsx
│   │   │   ├── PhotoField.tsx
│   │   │   └── PercentageField.tsx
│   │   ├── dashboard/
│   │   │   ├── LifeScoreCard.tsx
│   │   │   ├── ModuleCard.tsx
│   │   │   ├── StreakBadge.tsx
│   │   │   └── IncompleteBanner.tsx
│   │   ├── log/
│   │   │   ├── DateSelector.tsx
│   │   │   ├── ModuleAccordion.tsx
│   │   │   └── SaveIndicator.tsx
│   │   ├── charts/
│   │   │   ├── ScoreTrendChart.tsx
│   │   │   ├── FieldTrendChart.tsx
│   │   │   └── StreakCalendar.tsx
│   │   ├── scoring/
│   │   │   ├── GoalProgressBar.tsx
│   │   │   └── ScoreRing.tsx
│   │   ├── module-builder/
│   │   │   ├── FieldEditor.tsx
│   │   │   ├── GoalEditor.tsx
│   │   │   ├── ReminderEditor.tsx
│   │   │   ├── EmojiPicker.tsx
│   │   │   └── ColorPicker.tsx
│   │   └── common/
│   │       ├── StrictModeWarningModal.tsx
│   │       ├── ConfirmationModal.tsx
│   │       └── OfflineIndicator.tsx
│   │
│   ├── lib/
│   │   ├── notifications.ts          # Notification scheduling (Section 8)
│   │   ├── offlineQueue.ts           # Offline queue logic (Section 9)
│   │   ├── scoring.ts                # Client-side score computation (for optimistic UI)
│   │   ├── configIO.ts               # Import/export logic (Section 10)
│   │   ├── dateUtils.ts              # Date helpers using date-fns
│   │   ├── validation.ts             # Zod schemas for config validation
│   │   └── constants.ts              # App-wide constants
│   │
│   ├── hooks/
│   │   ├── useAuth.ts                # Clerk auth hook wrapper
│   │   ├── useOfflineQueue.ts        # Queue state and sync trigger
│   │   ├── useConnectivity.ts        # NetInfo wrapper
│   │   └── useUserTimezone.ts        # Timezone detection
│   │
│   ├── contexts/
│   │   └── OfflineQueueContext.tsx    # Context provider for offline state
│   │
│   └── types/
│       ├── index.ts                  # Shared TS types (Module, Entry, Field, Goal, etc.)
│       └── navigation.ts             # Navigation param types
│
├── convex/
│   ├── _generated/                   # Convex auto-generated
│   ├── schema.ts                     # Full schema (Section 3)
│   ├── auth.config.ts                # Clerk integration config
│   ├── modules.ts                    # Module CRUD mutations + queries
│   ├── entries.ts                    # Entry upsert + queries
│   ├── scores.ts                     # Score computation mutations + queries
│   ├── streaks.ts                    # Streak logic
│   ├── dashboard.ts                  # Dashboard aggregate queries
│   ├── analytics.ts                  # Trend queries
│   ├── users.ts                      # User mutations + queries
│   ├── seed.ts                       # Pre-built module templates + init
│   ├── crons.ts                      # Scheduled jobs
│   └── helpers/
│       ├── scoring.ts                # Shared scoring functions
│       └── dateHelpers.ts            # Server-side date utils
│
└── assets/
    └── ...                           # App icons, splash screen, etc.
```

---

## 16. SEEDING & FIRST-RUN FLOW

### 16.1 First Launch After Sign-Up

1. User completes sign-up via Clerk.
2. App calls `users:createOrGet` → creates user document.
3. App calls `seed:initializeDefaultModules` → creates 3 pre-built modules with their goals and reminders.
4. App syncs reminders → schedules local notifications.
5. App navigates to Dashboard.
6. Dashboard shows the 3 modules with empty entries for today.
7. Optional: Show a brief onboarding tooltip: "Welcome! Start by logging your first entry. Tap any module to begin."

### 16.2 Seed Function

```typescript
// convex/seed.ts
// Contains the full JSON definitions from Section 6 as TypeScript objects.
// The initializeDefaultModules mutation creates each module document.
// All field IDs, goal IDs, and reminder IDs are deterministic strings (not random).
```

---

## 17. STYLING & THEMING

### 17.1 Tamagui Configuration

- Use `@tamagui/config` as the base theme.
- Customize brand colors:
  - Primary: `#6366F1` (indigo — the Life Score accent)
  - Success: `#22C55E` (green — goals met)
  - Warning: `#F59E0B` (amber — partial)
  - Danger: `#EF4444` (red — missed, strict mode warnings)
  - Module colors are user-configured per module.

### 17.2 Dark Mode

- Support light, dark, and system-follow themes.
- All components use Tamagui theme tokens for colors (never hardcoded).
- Module accent colors should work on both light and dark backgrounds.

### 17.3 Typography

- Use Tamagui's default font stack.
- Key sizes: headings (H1-H3), body, caption, label.

### 17.4 Design Principles

- **Dense but not cramped.** The dashboard shows a lot of data. Use cards with clear spacing.
- **Color-coded modules.** Each module's color should be visible as a left border or header accent.
- **Minimal animations.** Subtle transitions for score changes, streak celebrations. Nothing flashy.
- **Accessible.** All interactive elements meet tap target size (44pt minimum). Color is not the only indicator (use icons alongside).

---

## 18. FUTURE-PROOFING (v1.1+ Hooks)

Build these hooks into v1.0 so future features are easy to add:

### 18.1 Sharing / Accountability Partner (v1.1)
- `users` table already has a structure that can support a `partners` or `shared_with` table later.
- Score documents include `userId`, making it easy to query another user's scores.
- Module configs already have a portable export format for sharing.

### 18.2 Health App Integration (v1.2)
- The `number` field type for steps/calories can be auto-populated via `react-native-health` (Apple) or Google Fit APIs.
- Add an `autoSource` field to the field config: `{ provider: "apple_health" | "google_fit", metric: "steps" | "calories" | ... }`.
- When present, the field auto-fetches on entry load and pre-fills (user can override).

### 18.3 Data Export (v1.2)
- All entries are in Convex with clean structure.
- Export query: fetch all entries for a date range, format as JSON or CSV.
- Use `expo-file-system` + `expo-sharing`.

### 18.4 Weekly Review Flow (v1.2)
- A guided screen that walks through each module's weekly performance.
- Uses existing weekly score data.
- Adds a `reviews` table for storing weekly reflection text.

### 18.5 Web Dashboard (v2.0)
- Convex backend is framework-agnostic. A React web app can use the exact same queries/mutations.
- Share all `convex/` code. Only the frontend is platform-specific.

---

## 19. IMPLEMENTATION ORDER

Build in this sequence. Each phase should be fully functional before moving to the next.

### Phase 1: Foundation (Days 1-3)
1. Initialize Expo project with TypeScript.
2. Set up Tamagui (theme config, provider).
3. Set up Convex (project, schema, dev environment).
4. Set up Clerk (auth config, Convex integration).
5. Build RootNavigator with auth flow (SignIn, SignUp screens).
6. Implement `users:createOrGet` mutation.
7. Verify: user can sign up, sign in, and reach an empty Dashboard shell.

### Phase 2: Data Model & Seeding (Days 3-5)
8. Implement full Convex schema.
9. Build seed function with all 3 pre-built module templates.
10. Implement module CRUD mutations and queries.
11. Trigger seed on first sign-up.
12. Build Module Manager screen (read-only list for now).
13. Verify: after sign-up, 3 modules exist and are queryable.

### Phase 3: Field Renderers (Days 5-8)
14. Build FieldRenderer dispatcher component.
15. Implement all 12 field type components (NumberField through PercentageField).
16. Build test screen that renders all field types with sample data.
17. Verify: every field type renders correctly and produces the correct value type.

### Phase 4: Logging (Days 8-11)
18. Build Log screen with date selector and module accordions.
19. Implement `entries:upsert` mutation with strict mode check.
20. Implement `entries:quickLog` mutation.
21. Implement `entries:getForDate` query.
22. Wire up field renderers to entry upsert (auto-save with debounce).
23. Add SaveIndicator component.
24. Verify: user can log entries for today, data persists, fields auto-save.

### Phase 5: Scoring (Days 11-14)
25. Implement scoring engine (Section 7) in `convex/helpers/scoring.ts`.
26. Implement `scores:computeDaily` mutation.
27. Implement `scores:computeOverallDaily` mutation.
28. Wire score computation into entry upsert flow.
29. Implement `streaks:update` mutation.
30. Implement score and streak queries.
31. Verify: logging entries produces correct scores with partial credit.

### Phase 6: Dashboard (Days 14-17)
32. Build LifeScoreCard with circular progress.
33. Build ModuleCard with score ring, streak badge, goal summary.
34. Build IncompleteBanner.
35. Implement `dashboard:getToday` and `dashboard:getWeek` queries.
36. Wire Dashboard screen to live Convex data.
37. Implement quick-log (boolean toggles) directly from ModuleCard.
38. Verify: dashboard shows real scores, updates reactively when entries change.

### Phase 7: Module Detail (Days 17-18)
39. Build ModuleDetailScreen with score ring, goal progress bars, streak calendar.
40. Wire to Convex queries.

### Phase 8: Module Builder (Days 18-22)
41. Build Module Builder wizard (5 steps).
42. Build field editor, goal editor, reminder editor components.
43. Build emoji picker and color picker.
44. Implement create flow → saves module to Convex.
45. Implement edit flow (pre-filled wizard from existing module).
46. Add delete module with confirmation.
47. Add drag-to-reorder in Module Manager.
48. Verify: user can create, edit, reorder, and delete custom modules.

### Phase 9: Config Import/Export (Days 22-24)
49. Implement config serialization (module → JSON).
50. Implement config validation (zod schema for import).
51. Build export flow (expo-sharing).
52. Build import flow (expo-document-picker → validation → preview → create).
53. Build ImportPreviewScreen.
54. Verify: export a module, delete it, import it back, all data intact.

### Phase 10: Trends & Analytics (Days 24-28)
55. Implement trend queries (score trends, field trends).
56. Build ScoreTrendChart (victory-native line chart).
57. Build FieldTrendChart (bar chart for steps, line for weight, etc.).
58. Build TrendsScreen with period selector and module cards.
59. Build FieldTrendScreen for drill-down.
60. Build StreakCalendar component.
61. Verify: charts render correctly with real data over time.

### Phase 11: Notifications (Days 28-30)
62. Implement notification permission request flow.
63. Build notification scheduling logic (Section 8).
64. Implement sync on app open.
65. Implement deep link handling (notification tap → Log screen).
66. Verify: reminders fire at correct times, tapping opens correct module.

### Phase 12: Offline Support (Days 30-33)
67. Implement offline queue in AsyncStorage.
68. Build useConnectivity hook.
69. Build OfflineQueueContext.
70. Implement queue drain on connectivity restore.
71. Build OfflineIndicator component.
72. Implement dashboard cache for offline reads.
73. Verify: log entries while airplane mode on, they sync when back online.

### Phase 13: Cron Jobs & Strict Mode (Days 33-35)
74. Implement nightly cron job (entry locking, weekly scores, streak maintenance).
75. Implement Strict Mode UI (locked entries, date picker restrictions, warning modal).
76. Verify: entries lock after grace period, strict mode toggle works with warning.

### Phase 14: Polish (Days 35-40)
77. Dark mode testing and fixes.
78. Empty states for all screens.
79. Loading skeletons.
80. Error handling and error boundaries.
81. Accessibility audit (tap targets, labels, contrast).
82. Performance audit (list virtualization, query optimization).
83. App icon and splash screen.
84. End-to-end testing of full user flow.

---

## APPENDIX A: Zod Validation Schema for Config Import

```typescript
// lib/validation.ts
import { z } from "zod";

const fieldTypeEnum = z.enum([
  "number", "duration", "boolean", "rating", "text",
  "counter", "checklist", "select", "multi_select",
  "time_of_day", "photo", "percentage",
]);

const goalOperatorEnum = z.enum(["gte", "lte", "eq", "truthy", "between"]);
const cadenceEnum = z.enum(["daily", "weekly"]);

const fieldSchema = z.object({
  id: z.string().min(1).max(64).regex(/^[a-z0-9_]+$/),
  label: z.string().min(1).max(100),
  type: fieldTypeEnum,
  unit: z.string().max(20).optional(),
  options: z.array(z.string().max(50)).optional(),
  ratingMax: z.number().int().min(2).max(10).optional(),
  placeholder: z.string().max(200).optional(),
  required: z.boolean(),
  sortOrder: z.number().int().min(0),
});

const goalSchema = z.object({
  id: z.string().min(1).max(64),
  fieldId: z.string(),
  cadence: cadenceEnum,
  operator: goalOperatorEnum,
  target: z.number(),
  targetMax: z.number().optional(),
  label: z.string().max(100).optional(),
});

const reminderSchema = z.object({
  id: z.string().min(1).max(64),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  days: z.array(z.number().int().min(0).max(6)),
  message: z.string().min(1).max(200),
  enabled: z.boolean(),
});

export const moduleConfigSchema = z.object({
  name: z.string().min(1).max(100),
  icon: z.string().min(1).max(10),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  weight: z.number().min(1).max(10),
  description: z.string().max(300).optional(),
  fields: z.array(fieldSchema).min(1).max(30),
  goals: z.array(goalSchema).max(30),
  reminders: z.array(reminderSchema).max(10),
});

export const importFileSchema = z.object({
  lifepulse_version: z.string(),
  type: z.enum(["module_config", "module_bundle"]),
  exportedAt: z.string(),
  module: moduleConfigSchema.optional(),
  modules: z.array(moduleConfigSchema).optional(),
}).refine(
  (data) => (data.type === "module_config" && data.module) ||
            (data.type === "module_bundle" && data.modules),
  { message: "Must include 'module' for single config or 'modules' for bundle" }
);
```

---

## APPENDIX B: Environment Variables

```
# .env (local development)
EXPO_PUBLIC_CONVEX_URL=https://your-project.convex.cloud
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...

# Convex dashboard environment variables
CLERK_JWT_ISSUER_DOMAIN=https://your-clerk-domain.clerk.accounts.dev
```

---

*End of document. This is the implementation blueprint. Hand this to Claude Code and build phase by phase.*
