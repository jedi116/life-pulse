import type { ModuleConfig, ModuleDefinition } from "../types";

type ModuleLike = Pick<ModuleConfig, "name"> | Pick<ModuleDefinition, "name"> | string;

function compactParts(parts: Array<string | number>) {
  return parts
    .map((part) => String(part).trim())
    .filter((part) => part.length > 0);
}

export function slugifyTestSegment(value: string | number) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function makeTestId(...parts: Array<string | number>) {
  return compactParts(parts).join(".");
}

export function getModuleSlug(module: ModuleLike) {
  return slugifyTestSegment(typeof module === "string" ? module : module.name);
}

export function getFieldBaseTestId(moduleName: string, fieldId: string) {
  return makeTestId("field", getModuleSlug(moduleName), slugifyTestSegment(fieldId));
}

export function getFieldControlTestId(moduleName: string, fieldId: string, control: string | number) {
  return makeTestId(getFieldBaseTestId(moduleName, fieldId), slugifyTestSegment(control));
}

export const testIds = {
  screen: {
    authOnboarding: "screen.auth.onboarding",
    authSignIn: "screen.auth.sign_in",
    authSignUp: "screen.auth.sign_up",
    dashboard: "screen.dashboard",
    coach: "screen.coach",
    goalDetail: "screen.coach.goal_detail",
    moduleDetail: "screen.dashboard.module_detail",
    log: "screen.log.daily",
    trends: "screen.trends",
    fieldTrend: "screen.trends.field_detail",
    settings: "screen.settings",
    moduleManager: "screen.settings.module_manager",
    importPreview: "screen.settings.import_preview",
    moduleBuilderBasics: "screen.builder.basics",
    moduleBuilderFields: "screen.builder.fields",
    moduleBuilderGoals: "screen.builder.goals",
    moduleBuilderReminders: "screen.builder.reminders",
    moduleBuilderReview: "screen.builder.review"
  },
  tabs: {
    dashboard: "tab.dashboard",
    coach: "tab.coach",
    log: "tab.log",
    trends: "tab.trends",
    settings: "tab.settings"
  },
  auth: {
    name: "input.auth.name",
    email: "input.auth.email",
    password: "input.auth.password",
    verificationCode: "input.auth.verification_code",
    submitSignIn: "button.auth.submit_sign_in",
    submitSignUp: "button.auth.submit_sign_up",
    submitVerification: "button.auth.submit_verification",
    resendCode: "button.auth.resend_code",
    startOver: "button.auth.start_over",
    goToSignUp: "button.auth.go_to_sign_up",
    goToSignIn: "button.auth.go_to_sign_in",
    onboardingNext: "button.auth.onboarding_next",
    onboardingBack: "button.auth.onboarding_back",
    onboardingCreateAccount: "button.auth.onboarding_create_account",
    onboardingSignIn: "button.auth.onboarding_sign_in",
    google: "button.auth.google",
    apple: "button.auth.apple"
  },
  dashboard: {
    coachCard: "card.dashboard.coach",
    coachFocusItem: (module: ModuleLike) => makeTestId("card.dashboard.coach.focus", getModuleSlug(module)),
    lifeScore: "card.dashboard.life_score",
    quickLogFab: "button.dashboard.quick_log_fab",
    quickLogSheet: "sheet.dashboard.quick_log",
    quickLogSheetModule: (module: ModuleLike) => makeTestId("sheet.dashboard.quick_log.module", getModuleSlug(module)),
    quickLogSheetSave: "button.dashboard.quick_log.save",
    cadence: (value: "daily" | "weekly") => makeTestId("seg.dashboard.cadence", value),
    moduleCard: (module: ModuleLike) => makeTestId("card.dashboard.module", getModuleSlug(module)),
    moduleLogButton: (module: ModuleLike) => makeTestId("button.dashboard.module.log", getModuleSlug(module)),
    moduleQuickLog: (module: ModuleLike, fieldId: string) => makeTestId("quick_log.dashboard", getModuleSlug(module), slugifyTestSegment(fieldId)),
    incompleteBanner: (module: ModuleLike) => makeTestId("banner.dashboard.incomplete", getModuleSlug(module))
  },
  moduleDetail: {
    cadence: (value: "daily" | "weekly") => makeTestId("seg.module_detail.cadence", value),
    logToday: "button.module_detail.log_today",
    editModule: "button.module_detail.edit_module"
  },
  log: {
    summary: "card.log.summary",
    saveIndicator: "indicator.log.save_state",
    datePill: (dateKey: string) => makeTestId("date_pill.log", dateKey),
    moduleAccordion: (module: ModuleLike) => makeTestId("accordion.log.module", getModuleSlug(module))
  },
  trends: {
    cadence: (value: "daily" | "weekly") => makeTestId("seg.trends.cadence", value),
    period: (value: string) => makeTestId("chip.trends.period", value),
    moduleCard: (module: ModuleLike) => makeTestId("card.trends.module", getModuleSlug(module)),
    fieldChip: (module: ModuleLike, fieldId: string) => makeTestId("chip.trends.field", getModuleSlug(module), slugifyTestSegment(fieldId))
  },
  settings: {
    name: "input.settings.name",
    email: "input.settings.email",
    timezone: "input.settings.timezone",
    signOut: "button.settings.sign_out",
    defaultView: (value: "daily" | "weekly") => makeTestId("seg.settings.default_view", value),
    weekStart: (value: number) => makeTestId("seg.settings.week_start", value),
    themeMode: (value: string) => makeTestId("seg.settings.theme_mode", value),
    themeStyle: (value: string) => makeTestId("seg.settings.theme_style", value),
    nudgeHour: (value: number) => makeTestId("seg.settings.nudge_hour", value),
    streakThreshold: (value: number) => makeTestId("seg.settings.streak_threshold", value),
    strictMode: "toggle.settings.strict_mode",
    notifications: "toggle.settings.notifications",
    openModuleManager: "button.settings.open_module_manager"
  },
  confirm: {
    strictModeDisable: "confirm.settings.strict_mode.disable",
    moduleDelete: (module: ModuleLike) => makeTestId("confirm.module_manager.delete", getModuleSlug(module))
  },
  moduleManager: {
    createModule: "button.module_manager.create",
    importConfig: "button.module_manager.import",
    exportAll: "button.module_manager.export_all",
    card: (module: ModuleLike) => makeTestId("card.module_manager.module", getModuleSlug(module)),
    toggle: (module: ModuleLike) => makeTestId("toggle.module_manager.module", getModuleSlug(module)),
    edit: (module: ModuleLike) => makeTestId("button.module_manager.edit", getModuleSlug(module)),
    export: (module: ModuleLike) => makeTestId("button.module_manager.export", getModuleSlug(module)),
    up: (module: ModuleLike) => makeTestId("button.module_manager.up", getModuleSlug(module)),
    down: (module: ModuleLike) => makeTestId("button.module_manager.down", getModuleSlug(module)),
    delete: (module: ModuleLike) => makeTestId("button.module_manager.delete", getModuleSlug(module))
  },
  builder: {
    basics: {
      name: "input.builder.basics.name",
      icon: "input.builder.basics.icon",
      description: "input.builder.basics.description",
      color: (value: string) => makeTestId("button.builder.basics.color", slugifyTestSegment(value)),
      weight: (value: number) => makeTestId("chip.builder.basics.weight", value),
      next: "button.builder.basics.next"
    },
    fields: {
      existing: (fieldId: string) => makeTestId("card.builder.fields", slugifyTestSegment(fieldId)),
      remove: (fieldId: string) => makeTestId("button.builder.fields.remove", slugifyTestSegment(fieldId)),
      label: "input.builder.fields.label",
      id: "input.builder.fields.id",
      unit: "input.builder.fields.unit",
      options: "input.builder.fields.options",
      placeholder: "input.builder.fields.placeholder",
      type: (fieldType: string) => makeTestId("chip.builder.fields.type", fieldType),
      ratingMax: (value: number) => makeTestId("chip.builder.fields.rating_max", value),
      required: "toggle.builder.fields.required",
      save: "button.builder.fields.save",
      back: "button.builder.fields.back",
      next: "button.builder.fields.next"
    },
    goals: {
      existing: (goalId: string) => makeTestId("card.builder.goals", slugifyTestSegment(goalId)),
      remove: (goalId: string) => makeTestId("button.builder.goals.remove", slugifyTestSegment(goalId)),
      field: (fieldId: string) => makeTestId("chip.builder.goals.field", slugifyTestSegment(fieldId)),
      cadence: (value: string) => makeTestId("chip.builder.goals.cadence", value),
      operator: (value: string) => makeTestId("chip.builder.goals.operator", value),
      target: "input.builder.goals.target",
      targetMax: "input.builder.goals.target_max",
      label: "input.builder.goals.label",
      save: "button.builder.goals.save",
      back: "button.builder.goals.back",
      next: "button.builder.goals.next"
    },
    reminders: {
      existing: (reminderId: string) => makeTestId("card.builder.reminders", slugifyTestSegment(reminderId)),
      remove: (reminderId: string) => makeTestId("button.builder.reminders.remove", slugifyTestSegment(reminderId)),
      time: "input.builder.reminders.time",
      day: (day: string | number) => makeTestId("chip.builder.reminders.day", day),
      message: "input.builder.reminders.message",
      enabled: "toggle.builder.reminders.enabled",
      save: "button.builder.reminders.save",
      back: "button.builder.reminders.back",
      next: "button.builder.reminders.next"
    },
    review: {
      back: "button.builder.review.back",
      save: "button.builder.review.save"
    }
  },
  importPreview: {
    card: (module: ModuleLike) => makeTestId("card.import_preview.module", getModuleSlug(module)),
    importCopy: "button.import_preview.copy",
    replaceMatching: "button.import_preview.replace"
  }
} as const;
