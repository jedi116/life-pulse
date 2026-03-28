import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { useAppTheme } from "../../hooks/useAppTheme";
import { useModuleBuilder } from "../../contexts/ModuleBuilderContext";
import type { SettingsStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<SettingsStackParamList, "ModuleEditor">;

export function ModuleEditorScreen({ navigation, route }: Props) {
  const palette = useAppTheme();
  const { startEdit } = useModuleBuilder();

  useEffect(() => {
    startEdit(route.params.moduleId);
    navigation.replace("ModuleBuilder", {
      screen: "ModuleBuilderBasics"
    });
  }, [navigation, route.params.moduleId, startEdit]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: palette.background
      }}
    >
      <ActivityIndicator size="large" color={palette.primary} />
    </View>
  );
}

