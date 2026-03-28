import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ModuleBuilderProvider } from "../contexts/ModuleBuilderContext";
import { ImportPreviewScreen } from "../screens/settings/ImportPreviewScreen";
import { ModuleEditorScreen } from "../screens/settings/ModuleEditorScreen";
import { ModuleManagerScreen } from "../screens/settings/ModuleManagerScreen";
import { ModuleBuilderBasicsScreen } from "../screens/settings/module-builder/ModuleBuilderBasicsScreen";
import { ModuleBuilderFieldsScreen } from "../screens/settings/module-builder/ModuleBuilderFieldsScreen";
import { ModuleBuilderGoalsScreen } from "../screens/settings/module-builder/ModuleBuilderGoalsScreen";
import { ModuleBuilderRemindersScreen } from "../screens/settings/module-builder/ModuleBuilderRemindersScreen";
import { ModuleBuilderReviewScreen } from "../screens/settings/module-builder/ModuleBuilderReviewScreen";
import { SettingsScreen } from "../screens/settings/SettingsScreen";
import type { ModuleBuilderStackParamList, SettingsStackParamList } from "../types/navigation";

const SettingsRootStack = createNativeStackNavigator<SettingsStackParamList>();
const BuilderStack = createNativeStackNavigator<ModuleBuilderStackParamList>();

function ModuleBuilderNavigator() {
  return (
    <BuilderStack.Navigator>
      <BuilderStack.Screen name="ModuleBuilderBasics" component={ModuleBuilderBasicsScreen} options={{ title: "Module Basics" }} />
      <BuilderStack.Screen name="ModuleBuilderFields" component={ModuleBuilderFieldsScreen} options={{ title: "Fields" }} />
      <BuilderStack.Screen name="ModuleBuilderGoals" component={ModuleBuilderGoalsScreen} options={{ title: "Goals" }} />
      <BuilderStack.Screen name="ModuleBuilderReminders" component={ModuleBuilderRemindersScreen} options={{ title: "Reminders" }} />
      <BuilderStack.Screen name="ModuleBuilderReview" component={ModuleBuilderReviewScreen} options={{ title: "Review" }} />
    </BuilderStack.Navigator>
  );
}

export function SettingsStack() {
  return (
    <ModuleBuilderProvider>
      <SettingsRootStack.Navigator>
        <SettingsRootStack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
        <SettingsRootStack.Screen name="ModuleManager" component={ModuleManagerScreen} options={{ title: "Module Manager" }} />
        <SettingsRootStack.Screen name="ImportPreview" component={ImportPreviewScreen} options={{ title: "Import Preview" }} />
        <SettingsRootStack.Screen name="ModuleEditor" component={ModuleEditorScreen} options={{ headerShown: false }} />
        <SettingsRootStack.Screen name="ModuleBuilder" component={ModuleBuilderNavigator} options={{ headerShown: false }} />
      </SettingsRootStack.Navigator>
    </ModuleBuilderProvider>
  );
}

