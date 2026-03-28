import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../components/common/ScreenShell";
import { AppTextField } from "../../components/common/TextField";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useAuth } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "SignUp">;

export function SignUpScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignUp = async () => {
    try {
      await signUp(name.trim() || "LifePulse User", email.trim());
    } catch (error) {
      Alert.alert("Sign-up failed", error instanceof Error ? error.message : "Try again.");
    }
  };

  return (
    <ScreenShell scroll={false} title="Create your account" subtitle="Sign up seeds the three built-in modules and drops you onto the dashboard.">
      <AppTextField label="Name" value={name} onChangeText={setName} />
      <AppTextField label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <AppTextField label="Password" secureTextEntry value={password} onChangeText={setPassword} />

      <Pressable onPress={handleSignUp} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
        <Text style={styles.primaryLabel}>Create Account</Text>
      </Pressable>

      <Pressable onPress={() => navigation.navigate("SignIn")}>
        <Text style={[styles.link, { color: palette.primary }]}>Already have an account? Sign In</Text>
      </Pressable>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8
  },
  primaryLabel: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800"
  },
  link: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  }
});

