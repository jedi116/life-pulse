import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

import { getCurrentUserRecord } from "./helpers/currentUser";
import { insertModuleFromDefinition } from "./helpers/modules";
import { moduleDraftValidator } from "./helpers/validators";

function ensureOwned<T extends { userId: unknown }>(record: T, userId: unknown) {
  if (record.userId !== userId) {
    throw new Error("You do not have access to that module.");
  }
}

function buildImportedName(name: string, existingNames: Set<string>) {
  if (!existingNames.has(name)) {
    existingNames.add(name);
    return name;
  }

  let counter = 1;
  let candidate = `${name} (imported)`;
  while (existingNames.has(candidate)) {
    counter += 1;
    candidate = `${name} (imported ${counter})`;
  }

  existingNames.add(candidate);
  return candidate;
}

export const listForCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUserRecord(ctx);
    const modules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();

    return modules.sort((left, right) => left.sortOrder - right.sortOrder);
  }
});

export const createModule = mutation({
  args: {
    draft: moduleDraftValidator
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const modules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();

    const sortOrder = modules.length + 1;
    return insertModuleFromDefinition(ctx, user._id, args.draft, sortOrder, false);
  }
});

export const updateModule = mutation({
  args: {
    moduleId: v.id("modules"),
    draft: moduleDraftValidator
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const module = await ctx.db.get(args.moduleId);

    if (!module) {
      throw new Error("Module not found.");
    }

    ensureOwned(module, user._id);

    await ctx.db.patch(module._id, {
      ...args.draft,
      updatedAt: new Date().toISOString()
    });

    return ctx.db.get(module._id);
  }
});

export const deleteModule = mutation({
  args: {
    moduleId: v.id("modules"),
    hardDelete: v.optional(v.boolean())
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const module = await ctx.db.get(args.moduleId);

    if (!module) {
      return null;
    }

    ensureOwned(module, user._id);

    if (!args.hardDelete) {
      await ctx.db.patch(module._id, {
        isActive: false,
        updatedAt: new Date().toISOString()
      });
      return ctx.db.get(module._id);
    }

    const entries = await ctx.db
      .query("entries")
      .withIndex("by_module_date", (query) => query.eq("moduleId", module._id))
      .collect();
    const scores = await ctx.db
      .query("scores")
      .withIndex("by_user_module_date", (query) => query.eq("userId", user._id).eq("moduleId", module._id))
      .collect();
    const streaks = await ctx.db
      .query("streaks")
      .withIndex("by_user_module", (query) => query.eq("userId", user._id).eq("moduleId", module._id))
      .collect();

    await Promise.all(entries.map((entry) => ctx.db.delete(entry._id)));
    await Promise.all(scores.map((score) => ctx.db.delete(score._id)));
    await Promise.all(streaks.map((streak) => ctx.db.delete(streak._id)));
    await ctx.db.delete(module._id);
    return null;
  }
});

export const reorderModules = mutation({
  args: {
    orderedIds: v.array(v.id("modules"))
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);

    await Promise.all(
      args.orderedIds.map(async (moduleId, index) => {
        const module = await ctx.db.get(moduleId);
        if (!module) {
          return;
        }

        ensureOwned(module, user._id);
        await ctx.db.patch(module._id, {
          sortOrder: index + 1,
          updatedAt: new Date().toISOString()
        });
      })
    );

    return true;
  }
});

export const toggleModuleActive = mutation({
  args: {
    moduleId: v.id("modules"),
    isActive: v.boolean()
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const module = await ctx.db.get(args.moduleId);

    if (!module) {
      throw new Error("Module not found.");
    }

    ensureOwned(module, user._id);
    await ctx.db.patch(module._id, {
      isActive: args.isActive,
      updatedAt: new Date().toISOString()
    });
    return ctx.db.get(module._id);
  }
});

export const importModules = mutation({
  args: {
    modules: v.array(moduleDraftValidator),
    replaceExisting: v.boolean()
  },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUserRecord(ctx);
    const currentModules = await ctx.db
      .query("modules")
      .withIndex("by_user", (query) => query.eq("userId", user._id))
      .collect();
    const existingNames = new Set(currentModules.map((module) => module.name));
    let nextSortOrder = currentModules.length + 1;

    for (const draft of args.modules) {
      const existing = currentModules.find((module) => module.name === draft.name);

      if (existing && args.replaceExisting) {
        await ctx.db.patch(existing._id, {
          ...draft,
          isBuiltIn: false,
          updatedAt: new Date().toISOString()
        });
        continue;
      }

      const name = buildImportedName(draft.name, existingNames);
      await insertModuleFromDefinition(
        ctx,
        user._id,
        {
          ...draft,
          name
        },
        nextSortOrder,
        false
      );
      nextSortOrder += 1;
    }

    return true;
  }
});
