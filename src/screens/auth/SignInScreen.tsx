import React, { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useSignIn } from "@clerk/expo";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AuthNotice } from "../../components/auth/AuthNotice";
import { BrandLogo } from "../../components/common/BrandLogo";
import { ScreenShell } from "../../components/common/ScreenShell";
import { AppTextField } from "../../components/common/TextField";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useAuth } from "../../hooks/useAuth";
import { clearAuthBootstrapHint } from "../../lib/authBootstrap";
import { isLiveBackendEnabled } from "../../lib/runtimeConfig";
import { testIds } from "../../lib/testIds";
import { typography } from "../../lib/typography";
import type { AuthStackParamList } from "../../types/navigation";
import { extractAuthErrorMessage } from "./authUtils";

type Props = NativeStackScreenProps<AuthStackParamList, "SignIn">;

function AuthPurposeCard() {
  const palette = useAppTheme();

  return (
    <View style={[styles.purposeCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.purposeTitle, { color: palette.text }]}>What LifePulse helps with</Text>
      <Text style={[styles.purposeText, { color: palette.textMuted }]}>
        Track custom areas of life with fast check-ins, clear streaks, and trend views that show what is actually improving.
      </Text>
    </View>
  );
}

function getFieldScopedErrors(message: string | null) {
  const normalized = message?.toLowerCase() ?? "";
  const passwordError = normalized.includes("password") ? message : null;
  const codeError = normalized.includes("code") || normalized.includes("verification") ? message : null;
  const emailError = !codeError && normalized.includes("email") ? message : null;
  const notice = passwordError || codeError || emailError ? null : message;

  return {
    notice,
    emailError,
    passwordError,
    codeError
  };
}

function LocalSignInScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSignIn = async () => {
    try {
      setAuthError(null);
      await signIn(email.trim(), password);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Try again.";
      setAuthError(message);
      Alert.alert("Sign-in failed", message);
    }
  };

  return (
    <ScreenShell
      testID={testIds.screen.authSignIn}
      title="Sign in"
      subtitle="Pick up where you left off and keep your dashboard, trends, and streaks moving."
    >
      <BrandLogo size={52} style={styles.brandLockup} />
      <AuthPurposeCard />
      <AuthNotice message={authError} tone="error" />
      <AppTextField testID={testIds.auth.email} label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <AppTextField testID={testIds.auth.password} label="Password" secureTextEntry value={password} onChangeText={setPassword} />

      <Pressable testID={testIds.auth.submitSignIn} onPress={handleSignIn} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
        <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>Sign in</Text>
      </Pressable>

      <View style={styles.socialWrap}>
        <Pressable
          testID={testIds.auth.google}
          onPress={() => Alert.alert("Google Sign-In", "Enable Google in Clerk and wire the OAuth flow for native sign-in.")}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Sign in with Google</Text>
        </Pressable>
        <Pressable
          testID={testIds.auth.apple}
          onPress={() => Alert.alert("Apple Sign-In", "Enable Apple in Clerk and wire the OAuth flow for native sign-in.")}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Sign in with Apple</Text>
        </Pressable>
      </View>

      <Pressable testID={testIds.auth.goToSignUp} onPress={() => navigation.navigate("SignUp")}>
        <Text style={[styles.link, { color: palette.primary }]}>Don&apos;t have an account? Sign up</Text>
      </Pressable>
    </ScreenShell>
  );
}

function LiveSignInScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { signIn, fetchStatus } = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showVerificationStep, setShowVerificationStep] = useState(false);
  const scopedErrors = getFieldScopedErrors(authError);

  const pendingVerification = signIn.status === "needs_client_trust";

  useEffect(() => {
    if (pendingVerification) {
      setShowVerificationStep(true);
    }
  }, [pendingVerification]);

  const handleSubmit = async () => {
    try {
      setAuthError(null);
      setStatusMessage(null);

      const passwordResult = await signIn.password({
        emailAddress: email.trim(),
        password
      });

      if (passwordResult.error) {
        throw passwordResult.error;
      }

      if (signIn.status === "complete") {
        const finalizeResult = await signIn.finalize({
          navigate: () => undefined
        });
        if (finalizeResult.error) {
          throw finalizeResult.error;
        }
        return;
      }

      if (signIn.status === "needs_client_trust") {
        const emailCodeFactor = signIn.supportedSecondFactors.find((factor) => factor.strategy === "email_code");
        if (!emailCodeFactor) {
          throw new Error("This sign-in needs extra verification, but email verification is not available.");
        }

        const sendCodeResult = await signIn.mfa.sendEmailCode();
        if (sendCodeResult.error) {
          throw sendCodeResult.error;
        }

        setShowVerificationStep(true);
        setStatusMessage(`We sent a verification code to ${email.trim()} to finish signing you in.`);
        return;
      }

      throw new Error("Clerk sign-in did not complete. Check your session tasks or second-factor settings.");
    } catch (error) {
      setAuthError(extractAuthErrorMessage(error, "We couldn't sign you in. Try again."));
    }
  };

  const handleVerify = async () => {
    try {
      setAuthError(null);
      setStatusMessage(null);

      const verifyResult = await signIn.mfa.verifyEmailCode({ code: code.trim() });
      if (verifyResult.error) {
        throw verifyResult.error;
      }

      if (signIn.status !== "complete" || !signIn.createdSessionId) {
        throw new Error("Your code was accepted, but Clerk has not finished creating the session yet.");
      }

      const finalizeResult = await signIn.finalize({
        navigate: () => undefined
      });
      if (finalizeResult.error) {
        throw finalizeResult.error;
      }
    } catch (error) {
      setAuthError(extractAuthErrorMessage(error, "We couldn't verify that sign-in code. Try again."));
    }
  };

  const handleResendCode = async () => {
    try {
      setAuthError(null);
      const resendResult = await signIn.mfa.sendEmailCode();
      if (resendResult.error) {
        throw resendResult.error;
      }

      setStatusMessage(`A fresh sign-in code is on its way to ${email.trim() || "your inbox"}.`);
    } catch (error) {
      setAuthError(extractAuthErrorMessage(error, "We couldn't send another code. Try again."));
    }
  };

  const handleStartOver = async () => {
    clearAuthBootstrapHint();
    setAuthError(null);
    setStatusMessage(null);
    setShowVerificationStep(false);
    setCode("");
    await signIn.reset();
  };

  if (showVerificationStep) {
    return (
      <ScreenShell
        testID={testIds.screen.authSignIn}
        title="Verify your sign in"
        subtitle="Enter the code from your email so we can safely reopen your dashboard."
      >
        <BrandLogo size={52} style={styles.brandLockup} />
        <AuthNotice message={statusMessage} />
        <AuthNotice message={scopedErrors.notice} tone="error" />
        <AppTextField
          testID={testIds.auth.verificationCode}
          label="Verification code"
          keyboardType="numeric"
          autoCapitalize="none"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          value={code}
          onChangeText={setCode}
          error={scopedErrors.codeError}
        />
        <Pressable
          testID={testIds.auth.submitVerification}
          onPress={handleVerify}
          style={[styles.primaryButton, { backgroundColor: palette.primary, opacity: fetchStatus === "fetching" ? 0.6 : 1 }]}
        >
          <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>Verify and continue</Text>
        </Pressable>
        <Pressable
          testID={testIds.auth.resendCode}
          onPress={() => void handleResendCode()}
          style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <Text style={[styles.secondaryLabel, { color: palette.text }]}>Send another code</Text>
        </Pressable>
        <Pressable testID={testIds.auth.startOver} onPress={() => void handleStartOver()}>
          <Text style={[styles.link, { color: palette.primary }]}>Start over</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      testID={testIds.screen.authSignIn}
      title="Sign in"
      subtitle="Come back to your modules, quick logs, trends, and current life score."
    >
      <BrandLogo size={52} style={styles.brandLockup} />
      <AuthPurposeCard />
      <AuthNotice message={scopedErrors.notice} tone="error" />
      <AppTextField
        testID={testIds.auth.email}
        label="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        error={scopedErrors.emailError}
      />
      <AppTextField
        testID={testIds.auth.password}
        label="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        error={scopedErrors.passwordError}
      />

      <Pressable
        testID={testIds.auth.submitSignIn}
        onPress={handleSubmit}
        style={[styles.primaryButton, { backgroundColor: palette.primary, opacity: fetchStatus === "fetching" ? 0.6 : 1 }]}
      >
        <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>Sign in</Text>
      </Pressable>

      <Text style={[styles.helperText, { color: palette.textMuted }]}>
        Google and Apple sign-in can be added after their Clerk OAuth providers are configured.
      </Text>

      <Pressable testID={testIds.auth.goToSignUp} onPress={() => navigation.navigate("SignUp")}>
        <Text style={[styles.link, { color: palette.primary }]}>Don&apos;t have an account? Sign up</Text>
      </Pressable>
    </ScreenShell>
  );
}

export function SignInScreen(props: Props) {
  return isLiveBackendEnabled() ? <LiveSignInScreen {...props} /> : <LocalSignInScreen {...props} />;
}

const styles = StyleSheet.create({
  brandLockup: {
    marginBottom: 4
  },
  purposeCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 8
  },
  purposeTitle: {
    ...typography.bodyStrong
  },
  purposeText: {
    ...typography.secondary
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4
  },
  primaryLabel: {
    ...typography.button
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
    ...typography.button
  },
  link: {
    ...typography.secondaryStrong,
    textAlign: "center"
  },
  helperText: {
    ...typography.caption,
    textAlign: "center"
  }
});
