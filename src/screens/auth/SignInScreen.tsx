import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenShell } from "../../components/common/ScreenShell";
import { AppTextField } from "../../components/common/TextField";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useAuth } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "SignIn">;

export function SignInScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignIn = async () => {
    try {
      await signIn(email.trim());
    } catch (error) {
      Alert.alert("Sign-in failed", error instanceof Error ? error.message : "Try again.");
    }
  };

  return (
    <ScreenShell
      scroll={false}
      title="Sign in"
      subtitle="Use your local account for now. Clerk is scaffolded in the project for real auth hookup."
    >
      <AppTextField label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <AppTextField label="Password" secureTextEntry value={password} onChangeText={setPassword} />

      <Pressable onPress={handleSignIn} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
        <Text style={styles.primaryLabel}>Sign In</Text>
      </Pressable>

      <View style={styles.socialWrap}>
        <Pressable style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Sign in with Google</Text>
        </Pressable>
        <Pressable style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Sign in with Apple</Text>
        </Pressable>
      </View>

      <Pressable onPress={() => navigation.navigate("SignUp")}>
        <Text style={[styles.link, { color: palette.primary }]}>Don&apos;t have an account? Sign Up</Text>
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
  socialWrap: {
    gap: 12
  },
  secondaryButton: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center"
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: "700"
  },
  link: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  }
});

