export async function createOrGetUser(args: { clerkId: string; name: string; email: string }) {
  return {
    ...args,
    note: "Wire this into Convex generated mutations after running convex dev."
  };
}

export async function updateUserSettings(args: { settings: Record<string, unknown> }) {
  return args;
}

