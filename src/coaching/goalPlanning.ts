import { MODULE_COLOR_PALETTE } from "../lib/constants";
import { prebuiltModules } from "../data/prebuiltModules";
import type { LifeArea, ModuleDraft, ReminderConfig } from "../types";
import type {
  CoachGoalDraft,
  CoachModulePlan,
  CoachPlanDraft,
  OnboardingAreaResponse,
  OnboardingPlanSeed
} from "./contracts";

export interface LifeAreaCardDefinition {
  lifeArea: LifeArea;
  icon: string;
  label: string;
  blurb: string;
}

export interface OnboardingQuestionOption {
  key: string;
  label: string;
  description?: string;
}

export interface OnboardingQuestionStep {
  id: "focus" | "detail" | "timeline" | "commitment";
  prompt: string;
  options: OnboardingQuestionOption[];
  allowCustom?: boolean;
}

const fitnessModule = prebuiltModules[0];
const learningModule = prebuiltModules[1];
const faithModule = prebuiltModules[2];

export const LIFE_AREA_CARDS: LifeAreaCardDefinition[] = [
  {
    lifeArea: "body_fitness",
    icon: "💪",
    label: "Body & Fitness",
    blurb: "Lose weight, build muscle, and move with more consistency."
  },
  {
    lifeArea: "learn_grow",
    icon: "🧠",
    label: "Learn & Grow",
    blurb: "Study, read, build skills, and sharpen your craft."
  },
  {
    lifeArea: "faith_spiritual",
    icon: "🙏",
    label: "Faith & Spiritual",
    blurb: "Prayer, scripture, reflection, and a deeper walk with God."
  },
  {
    lifeArea: "money_finances",
    icon: "💰",
    label: "Money & Finances",
    blurb: "Budget well, save intentionally, and reduce wasteful spending."
  },
  {
    lifeArea: "mental_wellness",
    icon: "🧘",
    label: "Mental Wellness",
    blurb: "Sleep better, lower stress, and create steadier inner rhythms."
  },
  {
    lifeArea: "career_work",
    icon: "💼",
    label: "Career & Work",
    blurb: "Interview prep, side projects, and professional growth."
  },
  {
    lifeArea: "relationships",
    icon: "❤️",
    label: "Relationships",
    blurb: "Be more present, communicate better, and invest in people."
  },
  {
    lifeArea: "custom",
    icon: "✨",
    label: "Custom Area",
    blurb: "Define a lane that is unique to what you are building next."
  }
];

function cloneModule(draft: ModuleDraft): ModuleDraft {
  return {
    ...draft,
    fields: draft.fields.map((field) => ({ ...field, options: field.options ? [...field.options] : undefined })),
    goals: draft.goals.map((goal) => ({ ...goal })),
    reminders: draft.reminders.map((reminder) => ({ ...reminder, days: [...reminder.days] }))
  };
}

function makeCustomModule(
  name: string,
  icon: string,
  color: string,
  description: string,
  reminders: ReminderConfig[]
): ModuleDraft {
  return {
    name,
    icon,
    color,
    weight: 6,
    description,
    fields: [
      { id: "session_completed", label: "Completed session", type: "boolean", required: true, sortOrder: 1 },
      { id: "time_invested", label: "Time invested", type: "duration", unit: "min", required: true, sortOrder: 2 },
      { id: "quality", label: "Quality", type: "rating", ratingMax: 5, required: false, sortOrder: 3 },
      { id: "notes", label: "Notes", type: "text", required: false, sortOrder: 4, placeholder: "What moved forward today?" }
    ],
    goals: [
      { id: "g_session", fieldId: "session_completed", cadence: "daily", operator: "truthy", target: 1, label: "Show up" },
      { id: "g_time", fieldId: "time_invested", cadence: "daily", operator: "gte", target: 30, label: "Put in 30 minutes" }
    ],
    reminders
  };
}

function pickColor(rank: number) {
  return MODULE_COLOR_PALETTE[rank % MODULE_COLOR_PALETTE.length];
}

function shiftTime(time: string, deltaHours: number) {
  const [hours, minutes] = time.split(":").map(Number);
  const shifted = (hours + deltaHours + 24) % 24;
  return `${String(shifted).padStart(2, "0")}:${String(minutes ?? 0).padStart(2, "0")}`;
}

function createDailyReminders(profile: OnboardingPlanSeed["profile"], primaryMessage: string, reflectionMessage: string): ReminderConfig[] {
  return [
    {
      id: "r_primary",
      time: profile.wakeTime,
      days: [],
      message: primaryMessage,
      enabled: true
    },
    {
      id: "r_evening",
      time: shiftTime(profile.bedTime, -2),
      days: [],
      message: reflectionMessage,
      enabled: true
    }
  ];
}

function priorityWeight(priority: number) {
  return Math.max(5, 10 - (priority - 1) * 1.5);
}

export function getQuestionStepsForArea(lifeArea: LifeArea, focusKey?: string): OnboardingQuestionStep[] {
  switch (lifeArea) {
    case "body_fitness":
      return [
        {
          id: "focus",
          prompt: "What matters most to you right now?",
          options: [
            { key: "lose_weight", label: "Lose weight" },
            { key: "build_muscle", label: "Build muscle / get stronger" },
            { key: "run_cardio", label: "Run or cardio endurance" },
            { key: "move_more", label: "Just move more consistently" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "detail",
          prompt: focusKey === "lose_weight" ? "How much do you want to lose?" : "What scale fits this goal best?",
          options:
            focusKey === "lose_weight"
              ? [
                  { key: "5_10", label: "5-10 lbs" },
                  { key: "10_25", label: "10-25 lbs" },
                  { key: "25_50", label: "25-50 lbs" },
                  { key: "50_plus", label: "50+ lbs" },
                  { key: "consistency", label: "I just need consistency first" }
                ]
              : [
                  { key: "starter", label: "Starter commitment" },
                  { key: "steady", label: "Steady push" },
                  { key: "serious", label: "Serious commitment" }
                ]
        },
        {
          id: "timeline",
          prompt: "When do you want to reach this by?",
          options: [
            { key: "3_months", label: "3 months" },
            { key: "6_months", label: "6 months" },
            { key: "12_months", label: "12 months" },
            { key: "open", label: "No deadline" }
          ]
        }
      ];
    case "learn_grow":
      return [
        {
          id: "focus",
          prompt: "What are you trying to learn or get better at?",
          options: [
            { key: "technical", label: "Technical skills" },
            { key: "interview_prep", label: "Interview prep" },
            { key: "reading", label: "Reading & knowledge" },
            { key: "course", label: "Course or certification" },
            { key: "side_project", label: "A side project" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "detail",
          prompt: focusKey === "interview_prep" ? "What kind of interviews?" : "How intense should this be?",
          options:
            focusKey === "interview_prep"
              ? [
                  { key: "big_tech", label: "FAANG / Big Tech" },
                  { key: "hedge_fund", label: "Hedge fund / fintech" },
                  { key: "startup", label: "Startup" },
                  { key: "general_swe", label: "General software engineering" }
                ]
              : [
                  { key: "light", label: "Light rhythm" },
                  { key: "steady", label: "Steady build" },
                  { key: "all_in", label: "All in" }
                ]
        },
        {
          id: "commitment",
          prompt: "How many hours per week can you commit?",
          options: [
            { key: "3_5", label: "3-5 hours" },
            { key: "5_10", label: "5-10 hours" },
            { key: "10_15", label: "10-15 hours" },
            { key: "15_plus", label: "15+ hours" }
          ]
        }
      ];
    case "faith_spiritual":
      return [
        {
          id: "focus",
          prompt: "What does spiritual growth look like for you?",
          options: [
            { key: "daily_prayer", label: "Build a daily prayer habit" },
            { key: "bible_study", label: "Study the Bible more deeply" },
            { key: "closer_to_god", label: "Grow my relationship with God" },
            { key: "church", label: "Find a church community" },
            { key: "all", label: "All of the above" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "commitment",
          prompt: "How much time can you give to this daily?",
          options: [
            { key: "10_15", label: "10-15 minutes" },
            { key: "15_30", label: "15-30 minutes" },
            { key: "30_60", label: "30-60 minutes" },
            { key: "60_plus", label: "60+ minutes" }
          ]
        }
      ];
    case "money_finances":
      return [
        {
          id: "focus",
          prompt: "What money goal feels most urgent?",
          options: [
            { key: "budget", label: "Budget better" },
            { key: "save", label: "Save money" },
            { key: "reduce_spend", label: "Reduce spending" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "commitment",
          prompt: "How hands-on do you want to be each day?",
          options: [
            { key: "simple", label: "Simple daily awareness" },
            { key: "steady", label: "Steady discipline" },
            { key: "strict", label: "Strict accountability" }
          ]
        }
      ];
    case "mental_wellness":
      return [
        {
          id: "focus",
          prompt: "What would help your mental wellness most right now?",
          options: [
            { key: "sleep", label: "Better sleep" },
            { key: "stress", label: "Reduce stress" },
            { key: "journaling", label: "Daily journaling" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "commitment",
          prompt: "How much time do you want to protect daily?",
          options: [
            { key: "10_15", label: "10-15 minutes" },
            { key: "15_30", label: "15-30 minutes" },
            { key: "30_plus", label: "30+ minutes" }
          ]
        }
      ];
    case "career_work":
      return [
        {
          id: "focus",
          prompt: "What career move matters most right now?",
          options: [
            { key: "interview_prep", label: "Interview prep" },
            { key: "side_project", label: "Side project" },
            { key: "skill_development", label: "Skill development" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "commitment",
          prompt: "How many hours per week can you protect?",
          options: [
            { key: "3_5", label: "3-5 hours" },
            { key: "5_10", label: "5-10 hours" },
            { key: "10_plus", label: "10+ hours" }
          ]
        }
      ];
    case "relationships":
      return [
        {
          id: "focus",
          prompt: "What do you want your relationships to improve most?",
          options: [
            { key: "quality_time", label: "Quality time" },
            { key: "communication", label: "Communication" },
            { key: "social_life", label: "Social life" },
            { key: "custom", label: "Something else" }
          ],
          allowCustom: true
        },
        {
          id: "commitment",
          prompt: "How intentional do you want to be weekly?",
          options: [
            { key: "light", label: "One intentional touchpoint" },
            { key: "steady", label: "Steady weekly investment" },
            { key: "deep", label: "Deep relationship reset" }
          ]
        }
      ];
    case "custom":
    default:
      return [
        {
          id: "focus",
          prompt: "What are you working toward in this custom area?",
          options: [{ key: "custom", label: "Describe it in your own words" }],
          allowCustom: true
        },
        {
          id: "commitment",
          prompt: "How much time or energy can you give it?",
          options: [
            { key: "light", label: "Light but consistent" },
            { key: "steady", label: "Steady commitment" },
            { key: "deep", label: "A major focus area" }
          ]
        }
      ];
  }
}

function responsePriorityRank(seed: OnboardingPlanSeed, lifeArea: LifeArea) {
  const index = seed.priorityOrder.findIndex((item) => item === lifeArea);
  return index >= 0 ? index + 1 : seed.selectedAreas.findIndex((item) => item.lifeArea === lifeArea) + 1;
}

function buildFitnessPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const base = cloneModule(fitnessModule);
  const reminders = createDailyReminders(
    seed.profile,
    "Start your body goal strong today.",
    "Log your movement and close the day honestly."
  );
  const color = pickColor(priority - 1);

  if (response.focusKey === "lose_weight") {
    base.name = "Weight Loss";
    base.description = "Track weight, calories, steps, and workouts for a steady cut.";
    base.color = color;
    base.weight = priorityWeight(priority);
    base.reminders = reminders;
    base.fields = base.fields.filter((field) =>
      ["daily_steps", "calorie_intake", "workout_completed", "workout_duration", "protein_intake", "weight"].includes(field.id)
    );
    base.goals = base.goals.filter((goal) =>
      ["g_workout", "g_workout_dur", "g_steps", "g_calories", "g_protein"].includes(goal.id)
    );

    return {
      lifeArea: response.lifeArea,
      goalTitle: `Lose ${response.detailLabel ?? "weight"}`,
      weight: base.weight,
      moduleDraft: base,
      goalDraft: {
        title: `Lose ${response.detailLabel ?? "weight"}`,
        lifeArea: response.lifeArea,
        icon: response.icon,
        type: "target",
        targetMetric: "weight",
        priority,
        deadline: response.timelineKey && response.timelineKey !== "open" ? response.timelineLabel : undefined,
        context: `${response.label}: ${response.focusLabel}${response.detailLabel ? `, ${response.detailLabel}` : ""}${response.timelineLabel ? `, ${response.timelineLabel}` : ""}`,
        commitmentLevel: response.detailLabel
      },
      reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
    };
  }

  if (response.focusKey === "build_muscle") {
    base.name = "Strength Training";
    base.description = "Build strength with consistent workouts, protein, and recovery awareness.";
  } else if (response.focusKey === "run_cardio") {
    base.name = "Cardio Training";
    base.description = "Build endurance with steady cardio volume and recovery.";
  } else {
    base.name = "Active Living";
    base.description = "Keep movement simple, visible, and easy to repeat.";
  }

  base.color = color;
  base.weight = priorityWeight(priority);
  base.reminders = reminders;

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusLabel,
    weight: base.weight,
    moduleDraft: base,
    goalDraft: {
      title: response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: response.focusKey === "move_more" ? "consistency" : "journey",
      consistencyMetric: response.focusKey === "move_more" ? "daily_steps" : undefined,
      consistencyTarget: response.focusKey === "move_more" ? 56000 : undefined,
      priority,
      context: response.summary,
      commitmentLevel: response.timelineLabel ?? response.detailLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildLearningPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const base = cloneModule(learningModule);
  const reminders = createDailyReminders(
    seed.profile,
    "Protect your learning block early today.",
    "Close the day by logging what you studied."
  );
  base.color = pickColor(priority - 1);
  base.weight = priorityWeight(priority);
  base.reminders = reminders;

  if (response.focusKey === "interview_prep") {
    base.name = "Interview Prep";
    base.description = "Track study time, problems solved, and confidence as you get ready for interviews.";
    return {
      lifeArea: response.lifeArea,
      goalTitle: `${response.detailLabel ?? "Interview"} prep`,
      weight: base.weight,
      moduleDraft: base,
      goalDraft: {
        title: `${response.detailLabel ?? "Interview"} prep`,
        lifeArea: response.lifeArea,
        icon: response.icon,
        type: "target",
        targetMetric: "problems_solved",
        targetValue:
          response.detailKey === "big_tech" ? 180
            : response.detailKey === "hedge_fund" ? 120
              : response.detailKey === "startup" ? 90
                : 100,
        priority,
        context: `${response.focusLabel}${response.detailLabel ? ` for ${response.detailLabel}` : ""}`,
        commitmentLevel: response.commitmentLabel
      },
      reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
    };
  }

  if (response.focusKey === "reading") {
    base.name = "Reading Habit";
    base.description = "Build a reading rhythm with consistent, trackable study blocks.";
    return {
      lifeArea: response.lifeArea,
      goalTitle: "Reading Habit",
      weight: base.weight,
      moduleDraft: base,
      goalDraft: {
        title: "Reading habit",
        lifeArea: response.lifeArea,
        icon: response.icon,
        type: "consistency",
        consistencyMetric: "study_time",
        consistencyTarget: 300,
        priority,
        context: response.summary,
        commitmentLevel: response.commitmentLabel
      },
      reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
    };
  }

  base.name = response.focusKey === "side_project" ? "Side Project Build" : "Skill Building";
  base.description = "Build skill depth with visible time, topics, and notes.";

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusLabel,
    weight: base.weight,
    moduleDraft: base,
    goalDraft: {
      title: response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: "journey",
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildFaithPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const base = cloneModule(faithModule);
  const reminders = createDailyReminders(
    seed.profile,
    "Start the day with God before the noise wins.",
    "Take a quiet moment to reflect before bed."
  );
  base.color = pickColor(priority - 1);
  base.weight = priorityWeight(priority);
  base.reminders = reminders;
  base.name = response.focusKey === "daily_prayer" ? "Prayer Life" : response.focusKey === "bible_study" ? "Bible Study" : "Walk With God";

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusKey === "all" ? "Daily prayer + Bible study" : response.focusLabel,
    weight: base.weight,
    moduleDraft: base,
    goalDraft: {
      title: response.focusKey === "all" ? "Daily prayer + Bible study" : response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: response.focusKey === "closer_to_god" || response.focusKey === "all" ? "journey" : "consistency",
      consistencyMetric: response.focusKey === "daily_prayer" ? "prayed" : response.focusKey === "bible_study" ? "bible_reading" : undefined,
      consistencyTarget: response.focusKey === "daily_prayer" || response.focusKey === "bible_study" ? 7 : undefined,
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildMoneyPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const reminders = createDailyReminders(
    seed.profile,
    "Check your money lane before the day gets messy.",
    "Review today's spending before it disappears."
  );
  const moduleDraft = makeCustomModule(
    response.focusKey === "save" ? "Savings Goal" : response.focusKey === "reduce_spend" ? "Spending Control" : "Budget Discipline",
    response.icon,
    pickColor(priority - 1),
    "Create daily awareness around your money decisions.",
    reminders
  );
  moduleDraft.weight = priorityWeight(priority);

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusLabel,
    weight: priorityWeight(priority),
    moduleDraft,
    goalDraft: {
      title: response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: response.focusKey === "save" || response.focusKey === "reduce_spend" ? "target" : "consistency",
      targetMetric: response.focusKey === "save" ? "time_invested" : undefined,
      consistencyMetric: response.focusKey === "budget" ? "session_completed" : undefined,
      consistencyTarget: response.focusKey === "budget" ? 7 : undefined,
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildMentalWellnessPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const reminders = createDailyReminders(
    seed.profile,
    "Protect your inner rhythm before the day runs you.",
    "Close the day with a calm reset."
  );
  const moduleDraft = makeCustomModule(
    response.focusKey === "sleep" ? "Sleep Health" : response.focusKey === "journaling" ? "Daily Journal" : "Stress Management",
    response.icon,
    pickColor(priority - 1),
    "Track the rhythms that make your mind feel steadier.",
    reminders
  );
  moduleDraft.weight = priorityWeight(priority);

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusLabel,
    weight: priorityWeight(priority),
    moduleDraft,
    goalDraft: {
      title: response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: response.focusKey === "sleep" || response.focusKey === "journaling" ? "consistency" : "journey",
      consistencyMetric: response.focusKey === "journaling" ? "session_completed" : undefined,
      consistencyTarget: response.focusKey === "journaling" ? 7 : undefined,
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildCareerPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const derivedResponse: OnboardingAreaResponse = response.focusKey === "interview_prep"
    ? { ...response, lifeArea: "learn_grow", icon: "🧠" }
    : response;

  if (response.focusKey === "interview_prep") {
    return buildLearningPlan(derivedResponse, seed, priority);
  }

  const reminders = createDailyReminders(
    seed.profile,
    "Move your career lane before your reactive work takes over.",
    "Leave a short note about what moved forward."
  );
  const moduleDraft = makeCustomModule(
    response.focusKey === "side_project" ? "Career Side Project" : "Professional Growth",
    response.icon,
    pickColor(priority - 1),
    "Give your next professional move a visible lane in the week.",
    reminders
  );
  moduleDraft.weight = priorityWeight(priority);

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusLabel,
    weight: priorityWeight(priority),
    moduleDraft,
    goalDraft: {
      title: response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: response.focusKey === "side_project" ? "journey" : "journey",
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildRelationshipPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const reminders = createDailyReminders(
    seed.profile,
    "Pick one person and be intentional today.",
    "Capture whether you actually invested in people today."
  );
  const moduleDraft = makeCustomModule(
    response.focusKey === "communication" ? "Communication" : response.focusKey === "social_life" ? "Social Life" : "Quality Time",
    response.icon,
    pickColor(priority - 1),
    "Make relationships visible enough to protect them.",
    reminders
  );
  moduleDraft.weight = priorityWeight(priority);

  return {
    lifeArea: response.lifeArea,
    goalTitle: response.focusLabel,
    weight: priorityWeight(priority),
    moduleDraft,
    goalDraft: {
      title: response.focusLabel,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: "journey",
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildCustomPlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed, priority: number): CoachModulePlan {
  const reminders = createDailyReminders(
    seed.profile,
    "Show up for your custom lane before the day escapes you.",
    "Leave a quick note about whether you protected it."
  );
  const title = response.customText?.trim() || response.focusLabel;
  const moduleDraft = makeCustomModule(title, response.icon, pickColor(priority - 1), response.summary, reminders);
  moduleDraft.weight = priorityWeight(priority);

  return {
    lifeArea: response.lifeArea,
    goalTitle: title,
    weight: priorityWeight(priority),
    moduleDraft,
    goalDraft: {
      title,
      lifeArea: response.lifeArea,
      icon: response.icon,
      type: "journey",
      priority,
      context: response.summary,
      commitmentLevel: response.commitmentLabel
    },
    reminderSummary: reminders.map((item) => `${item.time} - ${item.message}`)
  };
}

function buildModulePlan(response: OnboardingAreaResponse, seed: OnboardingPlanSeed): CoachModulePlan {
  const priority = responsePriorityRank(seed, response.lifeArea);

  switch (response.lifeArea) {
    case "body_fitness":
      return buildFitnessPlan(response, seed, priority);
    case "learn_grow":
      return buildLearningPlan(response, seed, priority);
    case "faith_spiritual":
      return buildFaithPlan(response, seed, priority);
    case "money_finances":
      return buildMoneyPlan(response, seed, priority);
    case "mental_wellness":
      return buildMentalWellnessPlan(response, seed, priority);
    case "career_work":
      return buildCareerPlan(response, seed, priority);
    case "relationships":
      return buildRelationshipPlan(response, seed, priority);
    case "custom":
    default:
      return buildCustomPlan(response, seed, priority);
  }
}

export function buildPlanDraft(seed: OnboardingPlanSeed, origin: CoachPlanDraft["origin"] = "onboarding"): CoachPlanDraft {
  const modules = seed.selectedAreas
    .slice()
    .sort((left, right) => responsePriorityRank(seed, left.lifeArea) - responsePriorityRank(seed, right.lifeArea))
    .map((response) => buildModulePlan(response, seed));
  const now = new Date().toISOString();
  const topGoal = modules[0]?.goalTitle ?? "your next chapter";

  return {
    id: `plan_${Date.now()}`,
    origin,
    status: "draft",
    title: `Plan for ${seed.profile.name || "you"}`,
    summary: `Your coach built ${modules.length} focused lanes around ${topGoal}, using your priorities, wake time, and commitment levels.`,
    modules,
    createdAt: now,
    updatedAt: now
  };
}
