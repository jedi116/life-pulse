import type { OnboardingPlanSeed } from "../coaching/contracts";

export interface AuthBootstrapHint {
  name?: string;
  email?: string;
  planSeed?: OnboardingPlanSeed;
}

type RuntimeGlobals = typeof globalThis & {
  __LIFEPULSE_AUTH_BOOTSTRAP__?: AuthBootstrapHint;
};

function getGlobals() {
  return globalThis as RuntimeGlobals;
}

export function setAuthBootstrapHint(hint: AuthBootstrapHint) {
  getGlobals().__LIFEPULSE_AUTH_BOOTSTRAP__ = hint;
}

export function consumeAuthBootstrapHint() {
  const globals = getGlobals();
  const hint = globals.__LIFEPULSE_AUTH_BOOTSTRAP__;
  delete globals.__LIFEPULSE_AUTH_BOOTSTRAP__;
  return hint;
}

export function peekAuthBootstrapHint() {
  return getGlobals().__LIFEPULSE_AUTH_BOOTSTRAP__;
}

export function clearAuthBootstrapHint() {
  delete getGlobals().__LIFEPULSE_AUTH_BOOTSTRAP__;
}
