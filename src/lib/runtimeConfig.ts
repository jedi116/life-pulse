import { isLocalE2EEnabled } from "./e2eRuntime";

function isConfigured(value: string | undefined, placeholder: string) {
  return Boolean(value && value.trim().length > 0 && value !== placeholder);
}

export const runtimeConfig = {
  convexUrl: process.env.EXPO_PUBLIC_CONVEX_URL,
  clerkPublishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY
};

export function hasLiveInfraConfig() {
  return (
    isConfigured(runtimeConfig.convexUrl, "https://your-project.convex.cloud") &&
    isConfigured(runtimeConfig.clerkPublishableKey, "pk_test_replace_me")
  );
}

export function isLiveBackendEnabled() {
  return hasLiveInfraConfig() && !isLocalE2EEnabled();
}
