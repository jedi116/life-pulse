import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { makeTestId } from "../../lib/testIds";
import { pickPhotoFromLibrary } from "../../services/platformIO";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface PhotoFieldProps {
  field: ModuleField;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
  testIDBase?: string;
}

export function PhotoField({ field, value, onChange, disabled, testIDBase }: PhotoFieldProps) {
  const palette = useAppTheme();

  const handlePick = async () => {
    const uri = await pickPhotoFromLibrary();
    if (uri) {
      onChange(uri);
    }
  };

  return (
    <FieldFrame field={field} testID={testIDBase}>
      {value ? <Image testID={testIDBase ? makeTestId(testIDBase, "preview") : undefined} source={{ uri: value }} style={styles.image} /> : null}
      <View style={styles.row}>
        <Pressable
          testID={testIDBase ? makeTestId(testIDBase, "pick") : undefined}
          disabled={disabled}
          onPress={handlePick}
          style={[styles.button, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.buttonLabel}>{value ? "Change Photo" : "Pick Photo"}</Text>
        </Pressable>
        {value ? (
          <Pressable
            testID={testIDBase ? makeTestId(testIDBase, "remove") : undefined}
            disabled={disabled}
            onPress={() => onChange(undefined)}
            style={[styles.button, { backgroundColor: palette.badge }]}
          >
            <Text style={[styles.secondaryLabel, { color: palette.text }]}>Remove</Text>
          </Pressable>
        ) : null}
      </View>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  image: {
    width: "100%",
    height: 180,
    borderRadius: 16
  },
  row: {
    flexDirection: "row",
    gap: 10
  },
  button: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center"
  },
  buttonLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700"
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: "700"
  }
});
