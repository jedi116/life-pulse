import * as ImagePicker from "expo-image-picker";
import React from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";
import { FieldFrame } from "./FieldFrame";
import type { ModuleField } from "../../types";

interface PhotoFieldProps {
  field: ModuleField;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
}

export function PhotoField({ field, value, onChange, disabled }: PhotoFieldProps) {
  const palette = useAppTheme();

  const handlePick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Photo permission needed", "Allow photo access to attach progress photos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8
    });

    if (!result.canceled && result.assets[0]) {
      onChange(result.assets[0].uri);
    }
  };

  return (
    <FieldFrame field={field}>
      {value ? <Image source={{ uri: value }} style={styles.image} /> : null}
      <View style={styles.row}>
        <Pressable
          disabled={disabled}
          onPress={handlePick}
          style={[styles.button, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.buttonLabel}>{value ? "Change Photo" : "Pick Photo"}</Text>
        </Pressable>
        {value ? (
          <Pressable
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

