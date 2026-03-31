import React from "react";
import { ClerkProvider, useAuth as useClerkAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";

import { isLiveBackendEnabled, runtimeConfig } from "../lib/runtimeConfig";

const convexClient = runtimeConfig.convexUrl
  ? new ConvexReactClient(runtimeConfig.convexUrl, {
      unsavedChangesWarning: false
    })
  : null;

function ConvexClerkBridge({ children }: React.PropsWithChildren) {
  if (!convexClient) {
    return <>{children}</>;
  }

  return (
    <ConvexProviderWithClerk client={convexClient} useAuth={useClerkAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

export function AppInfraProvider({ children }: React.PropsWithChildren) {
  if (!isLiveBackendEnabled()) {
    return <>{children}</>;
  }

  if (!runtimeConfig.clerkPublishableKey) {
    throw new Error("Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY.");
  }

  return (
    <ClerkProvider publishableKey={runtimeConfig.clerkPublishableKey} tokenCache={tokenCache}>
      <ConvexClerkBridge>{children}</ConvexClerkBridge>
    </ClerkProvider>
  );
}
