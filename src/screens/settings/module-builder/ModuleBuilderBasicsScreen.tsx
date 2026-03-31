import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ChoiceChip } from "../../../components/common/ChoiceChip";
import { AppTextField } from "../../../components/common/TextField";
import { ScreenShell } from "../../../components/common/ScreenShell";
import { useModuleBuilder } from "../../../contexts/ModuleBuilderContext";
import { useAppTheme } from "../../../hooks/useAppTheme";
import { MODULE_COLOR_PALETTE } from "../../../lib/constants";
import { testIds } from "../../../lib/testIds";
import type { ModuleBuilderStackParamList } from "../../../types/navigation";

type Props = NativeStackScreenProps<ModuleBuilderStackParamList, "ModuleBuilderBasics">;

export function ModuleBuilderBasicsScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { draft, updateDraft } = useModuleBuilder();

  return (
    <ScreenShell testID={testIds.screen.moduleBuilderBasics} title="Step 1: Basics" subtitle="Give the module a voice, a color, and a weight in your life score.">
      <AppTextField testID={testIds.builder.basics.name} label="Module Name" value={draft.name} onChangeText={(value) => updateDraft({ name: value })} />
      <AppTextField testID={testIds.builder.basics.icon} label="Icon (emoji)" value={draft.icon} onChangeText={(value) => updateDraft({ icon: value || "✨" })} />
      <View style={styles.paletteWrap}>
        {MODULE_COLOR_PALETTE.map((color) => (
          <Pressable
            key={color}
            testID={testIds.builder.basics.color(color)}
            onPress={() => updateDraft({ color })}
            style={[
              styles.colorSwatch,
              {
                backgroundColor: color,
                borderColor: draft.color === color ? palette.text : "transparent"
              }
            ]}
          />
        ))}
      </View>
      <AppTextField
        testID={testIds.builder.basics.description}
        label="Description"
        value={draft.description ?? ""}
        multiline
        onChangeText={(value) => updateDraft({ description: value })}
      />
      <View style={styles.weightWrap}>
        {[1, 3, 5, 7, 10].map((weight) => (
          <ChoiceChip key={weight} label={`${weight}`} testID={testIds.builder.basics.weight(weight)} selected={draft.weight === weight} onPress={() => updateDraft({ weight })} />
        ))}
      </View>

      <Pressable testID={testIds.builder.basics.next} onPress={() => navigation.navigate("ModuleBuilderFields")} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
        <Text style={styles.primaryLabel}>Next: Fields</Text>
      </Pressable>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  paletteWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3
  },
  weightWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center"
  },
  primaryLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800"
  }
});
