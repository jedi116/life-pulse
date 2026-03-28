import type { ModuleDefinition } from "../types";

export const prebuiltModules: ModuleDefinition[] = [
  {
    name: "Fitness & Body",
    icon: "💪",
    color: "#4CAF50",
    weight: 8,
    description: "Track workouts, steps, nutrition, and body metrics",
    fields: [
      { id: "workout_completed", label: "Workout Completed", type: "boolean", required: false, sortOrder: 1 },
      {
        id: "workout_type",
        label: "Workout Type",
        type: "select",
        options: ["Run", "Lift", "HIIT", "Swim", "Cycling", "Yoga", "Sports", "Walk", "Other"],
        required: false,
        sortOrder: 2
      },
      { id: "workout_duration", label: "Workout Duration", type: "duration", unit: "min", required: false, sortOrder: 3 },
      { id: "workout_intensity", label: "Workout Intensity", type: "rating", ratingMax: 10, required: false, sortOrder: 4 },
      {
        id: "daily_steps",
        label: "Daily Steps",
        type: "number",
        unit: "steps",
        placeholder: "e.g. 8500",
        required: true,
        sortOrder: 5
      },
      {
        id: "calorie_intake",
        label: "Calorie Intake",
        type: "number",
        unit: "kcal",
        placeholder: "e.g. 2200",
        required: true,
        sortOrder: 6
      },
      {
        id: "protein_intake",
        label: "Protein Intake",
        type: "number",
        unit: "g",
        placeholder: "e.g. 150",
        required: false,
        sortOrder: 7
      },
      { id: "water_intake", label: "Water Glasses", type: "counter", unit: "glasses", required: false, sortOrder: 8 },
      {
        id: "weight",
        label: "Body Weight",
        type: "number",
        unit: "lbs",
        placeholder: "e.g. 180",
        required: false,
        sortOrder: 9
      },
      {
        id: "meals_logged",
        label: "Meals Logged",
        type: "checklist",
        options: ["Breakfast", "Lunch", "Dinner", "Snacks"],
        required: false,
        sortOrder: 10
      },
      { id: "progress_photo", label: "Progress Photo", type: "photo", required: false, sortOrder: 11 }
    ],
    goals: [
      { id: "g_workout", fieldId: "workout_completed", cadence: "daily", operator: "truthy", target: 1 },
      { id: "g_workout_dur", fieldId: "workout_duration", cadence: "daily", operator: "gte", target: 45 },
      { id: "g_steps", fieldId: "daily_steps", cadence: "daily", operator: "gte", target: 10000 },
      { id: "g_calories", fieldId: "calorie_intake", cadence: "daily", operator: "lte", target: 2200 },
      { id: "g_protein", fieldId: "protein_intake", cadence: "daily", operator: "gte", target: 150 },
      { id: "g_water", fieldId: "water_intake", cadence: "daily", operator: "gte", target: 8 }
    ],
    reminders: [
      {
        id: "r_morning",
        time: "07:00",
        days: [],
        message: "Good morning! Log your weight and get moving 💪",
        enabled: true
      },
      {
        id: "r_evening",
        time: "20:00",
        days: [],
        message: "Log today's meals, workout, and steps before bed 🏃",
        enabled: true
      }
    ]
  },
  {
    name: "Knowledge & Skills",
    icon: "📚",
    color: "#2196F3",
    weight: 7,
    description: "Track learning hours, study topics, and skill development",
    fields: [
      { id: "study_time", label: "Study / Learning Time", type: "duration", unit: "min", required: true, sortOrder: 1 },
      {
        id: "topic_area",
        label: "Topic / Skill Area",
        type: "select",
        options: ["System Design", "DSA / LeetCode", "New Language", "Reading", "Career Skills", "Side Project", "Course", "Other"],
        required: false,
        sortOrder: 2
      },
      {
        id: "specific_topics",
        label: "Specific Topics Covered",
        type: "multi_select",
        options: ["Java", "Scala", "Go", "TypeScript", "React", "Distributed Systems", "Databases", "Algorithms", "Architecture", "DevOps", "AI/ML", "Other"],
        required: false,
        sortOrder: 3
      },
      {
        id: "what_learned",
        label: "What I Learned",
        type: "text",
        placeholder: "Key takeaways from today's study session...",
        required: false,
        sortOrder: 4
      },
      {
        id: "resource",
        label: "Book / Course / Resource",
        type: "text",
        placeholder: "e.g. Designing Data-Intensive Applications Ch. 5",
        required: false,
        sortOrder: 5
      },
      { id: "confidence_level", label: "Confidence in Material", type: "rating", ratingMax: 5, required: false, sortOrder: 6 },
      { id: "problems_solved", label: "Problems / Exercises Solved", type: "counter", unit: "problems", required: false, sortOrder: 7 }
    ],
    goals: [
      { id: "g_study_daily", fieldId: "study_time", cadence: "daily", operator: "gte", target: 60, label: "Study at least 1 hour" },
      { id: "g_problems", fieldId: "problems_solved", cadence: "daily", operator: "gte", target: 2, label: "Solve 2+ problems" },
      { id: "g_notes", fieldId: "what_learned", cadence: "daily", operator: "truthy", target: 1, label: "Write learning notes" }
    ],
    reminders: [
      {
        id: "r_study",
        time: "18:00",
        days: [],
        message: "Time to invest in yourself — what are you learning today? 📚",
        enabled: true
      }
    ]
  },
  {
    name: "Spiritual Life",
    icon: "🙏",
    color: "#9C27B0",
    weight: 9,
    description: "Track prayer, Bible study, and your walk with God",
    fields: [
      { id: "prayed", label: "Prayed Today", type: "boolean", required: true, sortOrder: 1 },
      { id: "prayer_duration", label: "Prayer Duration", type: "duration", unit: "min", required: false, sortOrder: 2 },
      { id: "prayer_quality", label: "Prayer Quality (Focused?)", type: "rating", ratingMax: 5, required: false, sortOrder: 3 },
      { id: "bible_reading", label: "Read the Bible", type: "boolean", required: true, sortOrder: 4 },
      {
        id: "verse_studied",
        label: "Verse / Passage Studied",
        type: "text",
        placeholder: "e.g. Romans 8:28 — And we know that...",
        required: false,
        sortOrder: 5
      },
      {
        id: "reflection",
        label: "Reflection / Journal",
        type: "text",
        placeholder: "What spoke to you today? What is God teaching you?",
        required: false,
        sortOrder: 6
      },
      { id: "church_attendance", label: "Attended Church", type: "boolean", required: false, sortOrder: 7 },
      {
        id: "prayer_types",
        label: "Prayer Focus",
        type: "multi_select",
        options: ["Praise", "Thanksgiving", "Confession", "Intercession", "Petition", "Listening"],
        required: false,
        sortOrder: 8
      },
      {
        id: "gratitude",
        label: "Gratitude Note",
        type: "text",
        placeholder: "What are you thankful for today?",
        required: false,
        sortOrder: 9
      },
      { id: "wake_up_time", label: "Wake-up Time", type: "time_of_day", required: false, sortOrder: 10 }
    ],
    goals: [
      { id: "g_prayer", fieldId: "prayed", cadence: "daily", operator: "truthy", target: 1 },
      { id: "g_prayer_dur", fieldId: "prayer_duration", cadence: "daily", operator: "gte", target: 15, label: "Pray 15+ minutes" },
      { id: "g_bible", fieldId: "bible_reading", cadence: "daily", operator: "truthy", target: 1 },
      { id: "g_journal", fieldId: "reflection", cadence: "daily", operator: "truthy", target: 1, label: "Write a reflection" },
      { id: "g_church", fieldId: "church_attendance", cadence: "weekly", operator: "truthy", target: 1 },
      { id: "g_wakeup", fieldId: "wake_up_time", cadence: "daily", operator: "lte", target: 390, label: "Wake up by 6:30 AM" }
    ],
    reminders: [
      {
        id: "r_morning_prayer",
        time: "06:00",
        days: [],
        message: "Start the day with God — time for prayer 🙏",
        enabled: true
      },
      {
        id: "r_evening_reflect",
        time: "21:00",
        days: [],
        message: "Evening reflection — what verse spoke to you today?",
        enabled: true
      },
      {
        id: "r_church",
        time: "08:00",
        days: [0],
        message: "It's Sunday — don't forget church! ⛪",
        enabled: true
      }
    ]
  }
];

