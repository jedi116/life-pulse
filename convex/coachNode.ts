"use node";

import { v } from "convex/values";
import { z } from "zod";

import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { buildPlanDraft } from "../src/coaching/goalPlanning";
import type { CoachProposalType, CoachSnapshot, OnboardingPlanSeed, WeeklyRetroOutput } from "../src/coaching/contracts";
import { emptyCoachSnapshot, emptyWeeklyRetro } from "../src/coaching/contracts";
import { getTodayKey } from "../src/lib/dateUtils";
import { onboardingPlanSeedValidator } from "./helpers/validators";

const COACH_CONTEXT_VERSION = "coach-context-v2";
const DAILY_PULSE_PROMPT_VERSION = "daily-pulse-v2";
const WEEKLY_RETRO_PROMPT_VERSION = "weekly-retro-v1";
const REPLY_PROMPT_VERSION = "coach-reply-v1";
const PLAN_DRAFT_PROMPT_VERSION = "coach-plan-draft-v1";

const llmFocusItemSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(120),
  reason: z.string().min(1).max(240),
  actionLabel: z.string().min(1).max(40)
});

const llmDailyPulseOutputSchema = z.object({
  headline: z.string().min(1).max(120),
  summary: z.string().min(1).max(320),
  focusItems: z.array(llmFocusItemSchema).max(3),
  weeklyInsight: z.object({
    title: z.string().min(1).max(120),
    summary: z.string().min(1).max(280),
    tone: z.enum(["attention", "steady", "celebration"]).optional()
  })
});

const llmWeeklyRetroSchema = z.object({
  headline: z.string().min(1).max(120),
  summary: z.string().min(1).max(320),
  goalSummaries: z.array(
    z.object({
      title: z.string().min(1).max(120),
      progressLabel: z.string().min(1).max(120),
      summary: z.string().min(1).max(220),
      tone: z.enum(["attention", "steady", "celebration"]).optional()
    })
  ).max(3),
  nextFocusTitle: z.string().min(1).max(120),
  nextFocusSummary: z.string().min(1).max(220),
  tone: z.enum(["attention", "steady", "celebration"]).optional()
});

const llmReplySchema = z.object({
  body: z.string().min(1).max(500),
  proposalCopy: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      title: z.string().min(1).max(120),
      summary: z.string().min(1).max(220)
    })
  ).max(4)
});

const llmPlanDraftSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(320)
});

function resolveCoachConfig() {
  const enabled = process.env.LIFEPULSE_COACH_ENABLED !== "false";
  const apiKey = process.env.LIFEPULSE_COACH_API_KEY;
  const model = process.env.LIFEPULSE_COACH_MODEL;

  if (!enabled || !apiKey || !model) {
    return null;
  }

  return {
    apiKey,
    model,
    baseUrl: (process.env.LIFEPULSE_COACH_API_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "")
  };
}

function buildInputHash(payload: unknown) {
  const source = JSON.stringify(payload);
  let hash = 2166136261;

  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

function createRequestId() {
  return `coach_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function extractMessageContent(content: unknown) {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    const textPart = content.find((part) => typeof part === "object" && part !== null && "text" in part);
    if (textPart && typeof textPart.text === "string") {
      return textPart.text;
    }
  }

  throw new Error("LLM response did not include text content.");
}

async function callCoachModel<T>(
  config: NonNullable<ReturnType<typeof resolveCoachConfig>>,
  promptVersion: string,
  system: string,
  payload: unknown,
  schema: z.ZodType<T>
) {
  const requestId = createRequestId();
  const startedAt = Date.now();

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
      "X-Client-Request-Id": requestId
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.35,
      response_format: {
        type: "json_object"
      },
      messages: [
        {
          role: "system",
          content: system
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              promptVersion,
              payload
            },
            null,
            2
          )
        }
      ]
    })
  });

  const latencyMs = Date.now() - startedAt;
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Coach LLM request failed (${response.status}): ${body}`);
  }

  const json = await response.json();
  const content = extractMessageContent(json?.choices?.[0]?.message?.content);
  const parsed = schema.parse(JSON.parse(content));

  return {
    parsed,
    requestId: response.headers.get("x-request-id") ?? requestId,
    latencyMs,
    tokensInput: json?.usage?.prompt_tokens ?? json?.usage?.input_tokens,
    tokensOutput: json?.usage?.completion_tokens ?? json?.usage?.output_tokens
  };
}

function normalizeDailySnapshot(snapshot: Record<string, any>): CoachSnapshot {
  return {
    date: snapshot.date,
    source: snapshot.source,
    headline: snapshot.headline,
    summary: snapshot.summary,
    focusItems: snapshot.focusItems,
    weeklyInsight: snapshot.weeklyInsight
  };
}

function normalizeWeeklyRetro(snapshot: Record<string, any>): WeeklyRetroOutput {
  return snapshot.weeklyRetro ?? {
    date: snapshot.date,
    source: snapshot.source,
    ...emptyWeeklyRetro
  };
}

function mergeDailyPulseCopy(deterministicCoach: CoachSnapshot, llmOutput: z.infer<typeof llmDailyPulseOutputSchema>) {
  const llmFocusItems = new Map(llmOutput.focusItems.map((item) => [item.id, item]));

  return {
    headline: llmOutput.headline,
    summary: llmOutput.summary,
    focusItems: deterministicCoach.focusItems.map((item) => {
      const llmItem = llmFocusItems.get(item.id);

      if (!llmItem) {
        return item;
      }

      return {
        ...item,
        title: llmItem.title,
        reason: llmItem.reason,
        actionLabel: llmItem.actionLabel
      };
    }),
    weeklyInsight: {
      ...deterministicCoach.weeklyInsight,
      title: llmOutput.weeklyInsight.title,
      summary: llmOutput.weeklyInsight.summary,
      tone: llmOutput.weeklyInsight.tone ?? deterministicCoach.weeklyInsight.tone
    }
  };
}

function mergeWeeklyRetroCopy(deterministicRetro: WeeklyRetroOutput, llmOutput: z.infer<typeof llmWeeklyRetroSchema>) {
  return {
    ...deterministicRetro,
    headline: llmOutput.headline,
    summary: llmOutput.summary,
    goalSummaries: deterministicRetro.goalSummaries.map((goal, index) => ({
      ...goal,
      ...(llmOutput.goalSummaries[index] ?? {})
    })),
    nextFocusTitle: llmOutput.nextFocusTitle,
    nextFocusSummary: llmOutput.nextFocusSummary,
    tone: llmOutput.tone ?? deterministicRetro.tone
  };
}

function extractLifeAreaFromMessage(message: string): { lifeArea: OnboardingPlanSeed["selectedAreas"][number]["lifeArea"]; focusKey: string; icon: string; label: string; summary: string; focusLabel: string } | null {
  const normalized = message.toLowerCase();

  if (normalized.includes("weight") || normalized.includes("fitness") || normalized.includes("workout")) {
    return {
      lifeArea: "body_fitness",
      focusKey: "lose_weight",
      icon: "💪",
      label: "Body & Fitness",
      summary: "Coach-generated body goal based on the user's message.",
      focusLabel: "Lose weight"
    };
  }

  if (normalized.includes("interview") || normalized.includes("leetcode") || normalized.includes("study")) {
    return {
      lifeArea: "learn_grow",
      focusKey: "interview_prep",
      icon: "🧠",
      label: "Learn & Grow",
      summary: "Coach-generated learning goal based on the user's message.",
      focusLabel: "Interview prep"
    };
  }

  if (normalized.includes("pray") || normalized.includes("bible") || normalized.includes("god") || normalized.includes("church")) {
    return {
      lifeArea: "faith_spiritual",
      focusKey: "daily_prayer",
      icon: "🙏",
      label: "Faith & Spiritual",
      summary: "Coach-generated spiritual goal based on the user's message.",
      focusLabel: "Build a daily prayer habit"
    };
  }

  if (normalized.includes("sleep") || normalized.includes("stress") || normalized.includes("journal")) {
    return {
      lifeArea: "mental_wellness",
      focusKey: "sleep",
      icon: "🧘",
      label: "Mental Wellness",
      summary: "Coach-generated wellness goal based on the user's message.",
      focusLabel: "Better sleep"
    };
  }

  return null;
}

function buildDeterministicReply(context: Record<string, any>) {
  const message = String(context.userMessage ?? "");
  const normalized = message.toLowerCase();
  const activeGoals = Array.isArray(context.activeGoals) ? context.activeGoals : [];
  const matchedGoal =
    activeGoals.find((goal: any) => normalized.includes(String(goal.title).toLowerCase())) ?? activeGoals[0];
  const proposalDrafts: Array<{ type: CoachProposalType; title: string; summary: string; payload: Record<string, unknown> }> = [];

  if ((normalized.includes("pause") || normalized.includes("take a break")) && matchedGoal) {
    proposalDrafts.push({
      type: "transition_goal",
      title: `Pause ${matchedGoal.title}`,
      summary: `Pause this goal so the coach stops pushing it until you reactivate it.`,
      payload: {
        goalId: matchedGoal.id,
        nextStatus: "paused",
        transitionMode: "pause"
      }
    });
  } else if ((normalized.includes("resume") || normalized.includes("reactivate")) && matchedGoal) {
    proposalDrafts.push({
      type: "transition_goal",
      title: `Reactivate ${matchedGoal.title}`,
      summary: "Bring this goal back into the active coaching loop.",
      payload: {
        goalId: matchedGoal.id,
        nextStatus: "active",
        transitionMode: "reactivate"
      }
    });
  } else if ((normalized.includes("complete") || normalized.includes("achieved") || normalized.includes("done")) && matchedGoal) {
    proposalDrafts.push({
      type: "transition_goal",
      title: `Mark ${matchedGoal.title} complete`,
      summary: "Archive this goal as achieved and preserve the history.",
      payload: {
        goalId: matchedGoal.id,
        nextStatus: "achieved",
        transitionMode: "achieve"
      }
    });
  } else if (normalized.includes("new goal") || normalized.includes("add goal") || normalized.includes("help me with")) {
    const suggestion = extractLifeAreaFromMessage(message);
    if (suggestion) {
      const seed: OnboardingPlanSeed = {
        selectedAreas: [
          {
            ...suggestion,
            detailKey: undefined,
            detailLabel: undefined,
            timelineKey: undefined,
            timelineLabel: undefined,
            commitmentKey: "steady",
            commitmentLabel: "Steady commitment"
          }
        ],
        priorityOrder: [suggestion.lifeArea],
        profile: {
          name: context.user?.name ?? "LifePulse User",
          wakeTime: "07:00",
          bedTime: "22:00"
        }
      };
      const plan = buildPlanDraft(seed, "replan");
      const firstModule = plan.modules[0];

      if (firstModule) {
        proposalDrafts.push({
          type: "create_goal",
          title: `Add ${firstModule.goalTitle}`,
          summary: `Create a new goal and matching module for ${firstModule.goalTitle}.`,
          payload: {
            ...firstModule.goalDraft,
            moduleDraft: firstModule.moduleDraft
          }
        });
      }
    }
  }

  const body =
    proposalDrafts.length > 0
      ? `I found a concrete next move. Review the draft below and approve it if it matches what you want.`
      : matchedGoal
        ? `From what I can see, ${matchedGoal.title} is still the clearest leverage point. If you want, ask me to pause it, reactivate it, mark it complete, or help you create a new goal.`
        : `I can help you turn this into a concrete draft. Ask me to add a goal, pause one, reactivate one, or mark one complete.`;

  return {
    body,
    proposalDrafts
  };
}

function mergeReplyCopy(
  deterministicReply: ReturnType<typeof buildDeterministicReply>,
  llmReply: z.infer<typeof llmReplySchema>
) {
  return {
    body: llmReply.body,
    proposalDrafts: deterministicReply.proposalDrafts.map((proposal, index) => {
      const llmProposal = llmReply.proposalCopy.find((item) => item.index === index);
      if (!llmProposal) {
        return proposal;
      }

      return {
        ...proposal,
        title: llmProposal.title,
        summary: llmProposal.summary
      };
    })
  };
}

export const generateDailyPulse = action({
  args: {
    date: v.optional(v.string()),
    force: v.optional(v.boolean())
  },
  handler: async (ctx, args) => {
    const date = args.date ?? getTodayKey();
    const startedAtIso = new Date().toISOString();
    const context = await ctx.runQuery(internal.coach.getDailyPulseContext, { date }) as Record<string, any>;

    if (context.existingSnapshot && !args.force) {
      return normalizeDailySnapshot(context.existingSnapshot);
    }

    const deterministicCoach = context.deterministicCoach as CoachSnapshot;
    const inputHash = buildInputHash({
      date: context.date,
      goals: context.activeGoals,
      modules: context.modules,
      deterministicCoach
    });
    const config = resolveCoachConfig();

    if (!config) {
      await ctx.runMutation(internal.coach.storeCoachSnapshot, {
        userId: context.userId,
        date,
        kind: "daily_pulse",
        source: "deterministic",
        headline: deterministicCoach.headline,
        summary: deterministicCoach.summary,
        focusItems: deterministicCoach.focusItems,
        weeklyInsight: deterministicCoach.weeklyInsight,
        weeklyRetro: undefined,
        contextVersion: COACH_CONTEXT_VERSION,
        model: undefined,
        inputHash,
        runStatus: "skipped",
        requestId: undefined,
        promptVersion: DAILY_PULSE_PROMPT_VERSION,
        latencyMs: undefined,
        tokensInput: undefined,
        tokensOutput: undefined,
        errorMessage: "LLM configuration missing. Stored deterministic coach output instead.",
        startedAt: startedAtIso,
        completedAt: new Date().toISOString()
      });

      return {
        date,
        source: "deterministic" as const,
        ...deterministicCoach
      };
    }

    try {
      const llmResult = await callCoachModel(
        config,
        DAILY_PULSE_PROMPT_VERSION,
        "You are the copy layer for LifePulse. Rewrite the deterministic daily coach snapshot into concise, direct, supportive mobile copy. Do not invent new actions, modules, or focus items. Preserve focus item ids. Return only valid JSON with keys headline, summary, focusItems, weeklyInsight.",
        {
          user: context.user,
          dashboard: context.dashboard,
          weekly: context.weekly,
          activeGoals: context.activeGoals,
          modules: context.modules,
          deterministicCoach
        },
        llmDailyPulseOutputSchema
      );
      const mergedCoach = mergeDailyPulseCopy(deterministicCoach, llmResult.parsed);

      await ctx.runMutation(internal.coach.storeCoachSnapshot, {
        userId: context.userId,
        date,
        kind: "daily_pulse",
        source: "llm_augmented",
        headline: mergedCoach.headline,
        summary: mergedCoach.summary,
        focusItems: mergedCoach.focusItems,
        weeklyInsight: mergedCoach.weeklyInsight,
        weeklyRetro: undefined,
        contextVersion: COACH_CONTEXT_VERSION,
        model: config.model,
        inputHash,
        runStatus: "succeeded",
        requestId: llmResult.requestId,
        promptVersion: DAILY_PULSE_PROMPT_VERSION,
        latencyMs: llmResult.latencyMs,
        tokensInput: llmResult.tokensInput,
        tokensOutput: llmResult.tokensOutput,
        errorMessage: undefined,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString()
      });

      return {
        date,
        source: "llm_augmented" as const,
        ...mergedCoach
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Coach generation failed.";

      await ctx.runMutation(internal.coach.storeCoachSnapshot, {
        userId: context.userId,
        date,
        kind: "daily_pulse",
        source: "deterministic",
        headline: deterministicCoach.headline,
        summary: deterministicCoach.summary,
        focusItems: deterministicCoach.focusItems,
        weeklyInsight: deterministicCoach.weeklyInsight,
        weeklyRetro: undefined,
        contextVersion: COACH_CONTEXT_VERSION,
        model: config.model,
        inputHash,
        runStatus: "failed",
        requestId: undefined,
        promptVersion: DAILY_PULSE_PROMPT_VERSION,
        latencyMs: undefined,
        tokensInput: undefined,
        tokensOutput: undefined,
        errorMessage: message,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString()
      });

      return {
        date,
        source: "deterministic" as const,
        ...deterministicCoach
      };
    }
  }
});

export const generateWeeklyRetro = action({
  args: {
    date: v.optional(v.string()),
    force: v.optional(v.boolean())
  },
  handler: async (ctx, args) => {
    const date = args.date ?? getTodayKey();
    const startedAtIso = new Date().toISOString();
    const context = await ctx.runQuery(internal.coach.getWeeklyRetroContext, { date }) as Record<string, any>;

    if (context.existingSnapshot && !args.force) {
      return normalizeWeeklyRetro(context.existingSnapshot);
    }

    const deterministicRetro = (context.deterministicRetro ?? emptyWeeklyRetro) as WeeklyRetroOutput;
    const inputHash = buildInputHash({
      date: context.date,
      goals: context.activeGoals,
      deterministicRetro
    });
    const config = resolveCoachConfig();

    if (!config) {
      await ctx.runMutation(internal.coach.storeCoachSnapshot, {
        userId: context.userId,
        date,
        kind: "weekly_retro",
        source: "deterministic",
        headline: deterministicRetro.headline,
        summary: deterministicRetro.summary,
        focusItems: [],
        weeklyInsight: {
          title: deterministicRetro.nextFocusTitle,
          summary: deterministicRetro.nextFocusSummary,
          tone: deterministicRetro.tone
        },
        weeklyRetro: deterministicRetro,
        contextVersion: COACH_CONTEXT_VERSION,
        model: undefined,
        inputHash,
        runStatus: "skipped",
        requestId: undefined,
        promptVersion: WEEKLY_RETRO_PROMPT_VERSION,
        latencyMs: undefined,
        tokensInput: undefined,
        tokensOutput: undefined,
        errorMessage: "LLM configuration missing. Stored deterministic weekly retro instead.",
        startedAt: startedAtIso,
        completedAt: new Date().toISOString()
      });

      return {
        date,
        source: "deterministic" as const,
        ...deterministicRetro
      };
    }

    try {
      const llmResult = await callCoachModel(
        config,
        WEEKLY_RETRO_PROMPT_VERSION,
        "You are the copy layer for LifePulse weekly retros. Rewrite the deterministic retro into concise, clear, encouraging mobile copy. Do not invent new goals or recommendations beyond the deterministic structure. Return only valid JSON with keys headline, summary, goalSummaries, nextFocusTitle, nextFocusSummary, tone.",
        {
          user: context.user,
          activeGoals: context.activeGoals,
          deterministicRetro
        },
        llmWeeklyRetroSchema
      );
      const mergedRetro = mergeWeeklyRetroCopy(deterministicRetro, llmResult.parsed);

      await ctx.runMutation(internal.coach.storeCoachSnapshot, {
        userId: context.userId,
        date,
        kind: "weekly_retro",
        source: "llm_augmented",
        headline: mergedRetro.headline,
        summary: mergedRetro.summary,
        focusItems: [],
        weeklyInsight: {
          title: mergedRetro.nextFocusTitle,
          summary: mergedRetro.nextFocusSummary,
          tone: mergedRetro.tone
        },
        weeklyRetro: mergedRetro,
        contextVersion: COACH_CONTEXT_VERSION,
        model: config.model,
        inputHash,
        runStatus: "succeeded",
        requestId: llmResult.requestId,
        promptVersion: WEEKLY_RETRO_PROMPT_VERSION,
        latencyMs: llmResult.latencyMs,
        tokensInput: llmResult.tokensInput,
        tokensOutput: llmResult.tokensOutput,
        errorMessage: undefined,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString()
      });

      return {
        date,
        source: "llm_augmented" as const,
        ...mergedRetro
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Weekly retro generation failed.";

      await ctx.runMutation(internal.coach.storeCoachSnapshot, {
        userId: context.userId,
        date,
        kind: "weekly_retro",
        source: "deterministic",
        headline: deterministicRetro.headline,
        summary: deterministicRetro.summary,
        focusItems: [],
        weeklyInsight: {
          title: deterministicRetro.nextFocusTitle,
          summary: deterministicRetro.nextFocusSummary,
          tone: deterministicRetro.tone
        },
        weeklyRetro: deterministicRetro,
        contextVersion: COACH_CONTEXT_VERSION,
        model: config.model,
        inputHash,
        runStatus: "failed",
        requestId: undefined,
        promptVersion: WEEKLY_RETRO_PROMPT_VERSION,
        latencyMs: undefined,
        tokensInput: undefined,
        tokensOutput: undefined,
        errorMessage: message,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString()
      });

      return {
        date,
        source: "deterministic" as const,
        ...deterministicRetro
      };
    }
  }
});

export const startPlanDraft = action({
  args: {
    seed: onboardingPlanSeedValidator,
    origin: v.optional(v.union(v.literal("onboarding"), v.literal("replan")))
  },
  handler: async (ctx, args): Promise<unknown> => {
    const origin = args.origin ?? "replan";
    const plan = buildPlanDraft(args.seed as OnboardingPlanSeed, origin);
    const config = resolveCoachConfig();

    if (!config) {
      return ctx.runMutation(internal.coach.storePlanDraft, {
        title: plan.title,
        summary: plan.summary,
        origin,
        seed: args.seed,
        plan
      });
    }

    try {
      const llmResult = await callCoachModel(
        config,
        PLAN_DRAFT_PROMPT_VERSION,
        "You are the copy layer for a goal-driven onboarding plan. Rewrite only the title and summary so the plan feels personal, direct, and motivating. Do not invent modules or goals. Return only valid JSON with keys title and summary.",
        {
          seed: args.seed,
          plan
        },
        llmPlanDraftSchema
      );

      return ctx.runMutation(internal.coach.storePlanDraft, {
        title: llmResult.parsed.title,
        summary: llmResult.parsed.summary,
        origin,
        seed: args.seed,
        plan: {
          ...plan,
          title: llmResult.parsed.title,
          summary: llmResult.parsed.summary
        }
      });
    } catch {
      return ctx.runMutation(internal.coach.storePlanDraft, {
        title: plan.title,
        summary: plan.summary,
        origin,
        seed: args.seed,
        plan
      });
    }
  }
});

export const sendCoachMessage = action({
  args: {
    message: v.string(),
    date: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const date = args.date ?? getTodayKey();
    await ctx.runMutation(internal.coach.ensureWorkspaceInternal, {});
      const context = await ctx.runQuery(internal.coach.getReplyContext, {
      userMessage: args.message,
      date
    }) as Record<string, any>;
    const deterministicReply = buildDeterministicReply(context);
    const config = resolveCoachConfig();

    if (!config) {
      await ctx.runMutation(internal.coach.storeAssistantReply, {
        userBody: args.message,
        assistantBody: deterministicReply.body,
        proposalDrafts: deterministicReply.proposalDrafts
      });

      return {
        body: deterministicReply.body,
        proposalCount: deterministicReply.proposalDrafts.length,
        source: "deterministic"
      };
    }

    try {
      const llmResult = await callCoachModel(
        config,
        REPLY_PROMPT_VERSION,
        "You are the copy layer for the LifePulse coach thread. Rewrite the deterministic assistant reply into concise, supportive mobile copy. Do not invent new proposal payloads. You may rewrite proposal titles and summaries only. Return only valid JSON with keys body and proposalCopy.",
        {
          user: context.user,
          activeGoals: context.activeGoals,
          latestDailyPulse: context.latestDailyPulse,
          latestWeeklyRetro: context.latestWeeklyRetro,
          lastMessages: context.messages,
          deterministicReply
        },
        llmReplySchema
      );
      const mergedReply = mergeReplyCopy(deterministicReply, llmResult.parsed);

      await ctx.runMutation(internal.coach.storeAssistantReply, {
        userBody: args.message,
        assistantBody: mergedReply.body,
        proposalDrafts: mergedReply.proposalDrafts
      });

      return {
        body: mergedReply.body,
        proposalCount: mergedReply.proposalDrafts.length,
        source: "llm_augmented"
      };
    } catch {
      await ctx.runMutation(internal.coach.storeAssistantReply, {
        userBody: args.message,
        assistantBody: deterministicReply.body,
        proposalDrafts: deterministicReply.proposalDrafts
      });

      return {
        body: deterministicReply.body,
        proposalCount: deterministicReply.proposalDrafts.length,
        source: "deterministic"
      };
    }
  }
});
