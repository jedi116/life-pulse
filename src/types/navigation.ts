import type { NavigatorScreenParams } from "@react-navigation/native";

export type AuthStackParamList = {
  Onboarding: undefined;
  SignIn: undefined;
  SignUp: undefined;
};

export type DashboardStackParamList = {
  Dashboard: undefined;
  ModuleDetail: { moduleId: string };
};

export type CoachStackParamList = {
  Coach: undefined;
  GoalDetail: { goalId: string };
};

export type LogStackParamList = {
  Log: { moduleId?: string; date?: string } | undefined;
};

export type TrendsStackParamList = {
  Trends: undefined;
  FieldTrend: { moduleId: string; fieldId: string };
};

export type ModuleBuilderStackParamList = {
  ModuleBuilderBasics: undefined;
  ModuleBuilderFields: undefined;
  ModuleBuilderGoals: undefined;
  ModuleBuilderReminders: undefined;
  ModuleBuilderReview: undefined;
};

export type SettingsStackParamList = {
  Settings: undefined;
  ModuleManager: undefined;
  ImportPreview: { importPayload: string };
  ModuleEditor: { moduleId: string };
  ModuleBuilder: NavigatorScreenParams<ModuleBuilderStackParamList> | undefined;
};

export type MainTabParamList = {
  DashboardTab: NavigatorScreenParams<DashboardStackParamList>;
  CoachTab: NavigatorScreenParams<CoachStackParamList>;
  LogTab: NavigatorScreenParams<LogStackParamList>;
  TrendsTab: NavigatorScreenParams<TrendsStackParamList>;
  SettingsTab: NavigatorScreenParams<SettingsStackParamList>;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};
