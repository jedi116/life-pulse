import { addDays } from "date-fns";
import { mutation } from "./_generated/server";
import { v } from "convex/values";

import { getCurrentUserRecord } from "./helpers/currentUser";
import {
  computeModuleCompletion,
  insertModuleFromDefinition,
  resolveUserDefaults,
  seedDefaultModules
} from "./helpers/modules";
import { fromDateKey, toDateKey } from "../src/lib/dateUtils";
import { QA_MODULE_DEFINITION } from "../src/lib/e2eScenario";
import type { EntryValue } from "../src/types";

function valuesForBuiltInModule(moduleName: string, offset: number): EntryValue[] {
  switch (moduleName) {
    case "Fitness & Body":
      return [
        { fieldId: "workout_completed", value: offset % 2 === 0 },
        { fieldId: "workout_duration", value: 35 + offset * 5 },
        { fieldId: "daily_steps", value: 7800 + offset * 450 },
        { fieldId: "calorie_intake", value: 2100 - offset * 25 },
        { fieldId: "protein_intake", value: 110 + offset * 6 },
        { fieldId: "water_intake", value: 6 + (offset % 4) }
      ];
    case "Knowledge & Skills":
      return [
        { fieldId: "study_time", value: 40 + offset * 8 },
        { fieldId: "topic_area", value: offset % 2 === 0 ? "System Design" : "React" },
        { fieldId: "specific_topics", value: offset % 2 === 0 ? ["Distributed Systems", "Databases"] : ["React", "TypeScript"] },
        { fieldId: "what_learned", value: `Seeded learning note ${offset + 1}` },
        { fieldId: "resource", value: `Seeded resource ${offset + 1}` },
        { fieldId: "confidence_level", value: Math.min(5, 3 + (offset % 3)) },
        { fieldId: "problems_solved", value: 1 + offset }
      ];
    case "Spiritual Life":
      return [
        { fieldId: "prayed", value: true },
        { fieldId: "prayer_duration", value: 12 + offset * 2 },
        { fieldId: "prayer_quality", value: Math.min(5, 3 + (offset % 2)) },
        { fieldId: "bible_reading", value: offset !== 2 },
        { fieldId: "reflection", value: `Seeded reflection ${offset + 1}` },
        { fieldId: "church_attendance", value: offset === 6 },
        { fieldId: "prayer_types", value: ["Praise", "Thanksgiving"] },
        { fieldId: "gratitude", value: `Seeded gratitude ${offset + 1}` },
        { fieldId: "wake_up_time", value: `0${6 + (offset % 2)}:3${offset % 5}` }
      ];
    default:
      return [];
  }
}

function valuesForQaModule(offset: number): EntryValue[] {
  return [
    { fieldId: "qa_number", value: 5 + offset },
    { fieldId: "qa_duration", value: 25 + offset * 5 },
    { fieldId: "qa_boolean", value: offset % 2 === 0 },
    { fieldId: "qa_rating", value: Math.min(5, 2 + offset) },
    { fieldId: "qa_text", value: `QA note ${offset + 1}` },
    { fieldId: "qa_counter", value: 1 + offset },
    { fieldId: "qa_checklist", value: ["Alpha", "Beta"].slice(0, 1 + (offset % 2)) },
    { fieldId: "qa_select", value: offset % 2 === 0 ? "Red" : "Blue" },
    { fieldId: "qa_multi_select", value: offset % 2 === 0 ? ["One", "Three"] : ["Two"] },
    { fieldId: "qa_time_of_day", value: `0${6 + (offset % 3)}:1${offset % 6}` },
    { fieldId: "qa_photo", value: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lEiYAAAAASUVORK5CYII=" },
    { fieldId: "qa_percentage", value: Math.min(100, 35 + offset * 10) }
  ];
}

export const prepareE2EState = mutation({
  args: {
    scenario: v.union(v.literal("blank"), v.literal("seeded")),
    anchorDate: v.string()
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);

    const modules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();
    const entries = await ctx.db
      .query("entries")
      .withIndex("by_user_date", (query) => query.eq("userId", user._id))
      .collect();
    const syncLog = await ctx.db
      .query("syncLog")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();

    for (const module of modules) {
      const scores = await ctx.db
        .query("scores")
        .withIndex("by_user_module_date", (query) => query.eq("userId", user._id).eq("moduleId", module._id))
        .collect();
      const streaks = await ctx.db
        .query("streaks")
        .withIndex("by_user_module", (query) => query.eq("userId", user._id).eq("moduleId", module._id))
        .collect();

      await Promise.all(scores.map((score) => ctx.db.delete(score._id)));
      await Promise.all(streaks.map((streak) => ctx.db.delete(streak._id)));
    }

    await Promise.all(entries.map((entry) => ctx.db.delete(entry._id)));
    await Promise.all(syncLog.map((record) => ctx.db.delete(record._id)));
    await Promise.all(modules.map((module) => ctx.db.delete(module._id)));

    await ctx.db.patch(user._id, {
      settings: resolveUserDefaults()
    });

    await seedDefaultModules(ctx, user._id);

    const seededModules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();

    const qaModuleId = await insertModuleFromDefinition(ctx, user._id, QA_MODULE_DEFINITION, seededModules.length + 1, false);
    const refreshedModules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();
    const moduleByName = new Map(refreshedModules.map((module) => [module.name, module]));
    const qaModule = await ctx.db.get(qaModuleId);

    if (args.scenario === "seeded") {
      for (let offset = 0; offset < 7; offset += 1) {
        const date = toDateKey(addDays(fromDateKey(args.anchorDate), -offset));

        for (const moduleName of ["Fitness & Body", "Knowledge & Skills", "Spiritual Life"] as const) {
          const module = moduleByName.get(moduleName);
          if (!module) {
            continue;
          }

          const values = valuesForBuiltInModule(moduleName, offset);
          await ctx.db.insert("entries", {
            userId: user._id,
            moduleId: module._id,
            date,
            values,
            isComplete: computeModuleCompletion(module, values),
            completedAt: `${date}T21:00:00.000Z`,
            updatedAt: `${date}T21:00:00.000Z`
          });
        }

        if (qaModule) {
          const values = valuesForQaModule(offset);
          await ctx.db.insert("entries", {
            userId: user._id,
            moduleId: qaModule._id,
            date,
            values,
            isComplete: computeModuleCompletion(qaModule, values),
            completedAt: `${date}T21:00:00.000Z`,
            updatedAt: `${date}T21:00:00.000Z`
          });
        }
      }
    }

    return {
      ok: true,
      scenario: args.scenario
    };
  }
});
