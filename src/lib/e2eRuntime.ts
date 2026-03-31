import type { ImportFile, PersistedAppState } from "../types";

export interface RecordedShare {
  kind: "module" | "bundle";
  fileName: string;
  payload: string;
  createdAt: string;
}

interface E2EState {
  importFixture: ImportFile | null;
  nextPhotoUri: string | null;
  confirmResponses: Record<string, string>;
  shares: RecordedShare[];
}

interface RuntimeHandlers {
  resetAppState: () => Promise<void>;
  seedAuthenticatedScenario: () => Promise<void>;
  getAppState: () => PersistedAppState;
  markAuthOnboardingSeen?: () => Promise<void>;
  prepareLiveScenario?: (scenario: "blank" | "seeded", anchorDate: string) => Promise<void>;
}

export interface LifePulseE2ERuntime {
  isEnabled: boolean;
  mode: "local" | "live";
  resetAppState: () => Promise<void>;
  seedAuthenticatedScenario: () => Promise<void>;
  markAuthOnboardingSeen: () => Promise<void>;
  prepareLiveScenario: (scenario: "blank" | "seeded", anchorDate: string) => Promise<void>;
  setImportFixture: (payload: ImportFile | null) => void;
  setNextPhotoUri: (uri: string | null) => void;
  setConfirmResponse: (actionId: string, choiceId: string) => void;
  clearShareRecords: () => void;
  getShareRecords: () => RecordedShare[];
  getAppState: () => PersistedAppState;
}

type RuntimeGlobals = typeof globalThis & {
  __LIFEPULSE_E2E__?: LifePulseE2ERuntime;
  __LIFEPULSE_E2E_STATE__?: E2EState;
};

function getRuntimeGlobals(): RuntimeGlobals {
  return globalThis as RuntimeGlobals;
}

export function isE2EEnabled() {
  return isLocalE2EEnabled() || isLiveE2EEnabled();
}

export function isLocalE2EEnabled() {
  return process.env.EXPO_PUBLIC_E2E === "1";
}

export function isLiveE2EEnabled() {
  return process.env.EXPO_PUBLIC_E2E_LIVE === "1";
}

function getDefaultState(): E2EState {
  return {
    importFixture: null,
    nextPhotoUri: null,
    confirmResponses: {},
    shares: []
  };
}

function ensureState() {
  const globals = getRuntimeGlobals();
  if (!globals.__LIFEPULSE_E2E_STATE__) {
    globals.__LIFEPULSE_E2E_STATE__ = getDefaultState();
  }

  return globals.__LIFEPULSE_E2E_STATE__;
}

export function setImportFixture(payload: ImportFile | null) {
  if (!isE2EEnabled()) {
    return;
  }

  ensureState().importFixture = payload;
}

export function consumeImportFixture() {
  if (!isE2EEnabled()) {
    return null;
  }

  return ensureState().importFixture;
}

export function setNextPhotoUri(uri: string | null) {
  if (!isE2EEnabled()) {
    return;
  }

  ensureState().nextPhotoUri = uri;
}

export function consumeNextPhotoUri() {
  if (!isE2EEnabled()) {
    return undefined;
  }

  const state = ensureState();
  if (state.nextPhotoUri === null) {
    return undefined;
  }

  const value = state.nextPhotoUri;
  state.nextPhotoUri = null;
  return value;
}

export function setConfirmResponse(actionId: string, choiceId: string) {
  if (!isE2EEnabled()) {
    return;
  }

  ensureState().confirmResponses[actionId] = choiceId;
}

export function consumeConfirmResponse(actionId: string) {
  if (!isE2EEnabled()) {
    return undefined;
  }

  const state = ensureState();
  const choice = state.confirmResponses[actionId];

  if (choice) {
    delete state.confirmResponses[actionId];
  }

  return choice;
}

export function recordShare(record: RecordedShare) {
  if (!isE2EEnabled()) {
    return;
  }

  ensureState().shares.push(record);
}

export function clearShareRecords() {
  if (!isE2EEnabled()) {
    return;
  }

  ensureState().shares = [];
}

export function getShareRecords() {
  if (!isE2EEnabled()) {
    return [];
  }

  return ensureState().shares.slice();
}

export function registerE2ERuntime(handlers: RuntimeHandlers) {
  if (!isE2EEnabled()) {
    return;
  }

  const globals = getRuntimeGlobals();
  ensureState();
  globals.__LIFEPULSE_E2E__ = {
    isEnabled: true,
    mode: isLiveE2EEnabled() ? "live" : "local",
    resetAppState: handlers.resetAppState,
    seedAuthenticatedScenario: handlers.seedAuthenticatedScenario,
    markAuthOnboardingSeen: async () => {
      if (!handlers.markAuthOnboardingSeen) {
        return;
      }

      await handlers.markAuthOnboardingSeen();
    },
    prepareLiveScenario: async (scenario, anchorDate) => {
      if (!handlers.prepareLiveScenario) {
        throw new Error("Live E2E scenario preparation is not available in this app mode.");
      }

      await handlers.prepareLiveScenario(scenario, anchorDate);
    },
    setImportFixture,
    setNextPhotoUri,
    setConfirmResponse,
    clearShareRecords,
    getShareRecords,
    getAppState: handlers.getAppState
  };
}
