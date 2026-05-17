import React, { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useSignUp } from "@clerk/expo";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AuthNotice } from "../../components/auth/AuthNotice";
import { PasswordChecklist } from "../../components/auth/PasswordChecklist";
import { BrandLogo } from "../../components/common/BrandLogo";
import { ScreenShell } from "../../components/common/ScreenShell";
import { AppTextField } from "../../components/common/TextField";
import { useAppContext } from "../../contexts/AppContext";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useAuth } from "../../hooks/useAuth";
import { clearAuthBootstrapHint, peekAuthBootstrapHint, setAuthBootstrapHint } from "../../lib/authBootstrap";
import { isLiveBackendEnabled } from "../../lib/runtimeConfig";
import { testIds } from "../../lib/testIds";
import { typography } from "../../lib/typography";
import type { AuthStackParamList } from "../../types/navigation";
import { extractAuthErrorMessage } from "./authUtils";

type Props = NativeStackScreenProps<AuthStackParamList, "SignUp">;

type PasswordRuleKey =
  | "min_length"
  | "require_lowercase"
  | "require_uppercase"
  | "require_numbers"
  | "require_special_char";

type SupportedSignUpField =
  | "email_address"
  | "password"
  | "first_name"
  | "last_name"
  | "legal_accepted"
  | "phone_number";

function AuthPurposeCard() {
  const palette = useAppTheme();

  return (
    <View style={[styles.purposeCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.purposeTitle, { color: palette.text }]}>What happens after sign up</Text>
      <Text style={[styles.purposeText, { color: palette.textMuted }]}>
        LifePulse gives you a home dashboard, seeded starter modules, quick logging, streaks, and trend views so you can see your momentum across life areas at a glance.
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

function supportsSignUpField(
  signUp: Pick<
    ReturnType<typeof useSignUp>["signUp"],
    "requiredFields" | "optionalFields"
  >,
  field: SupportedSignUpField
) {
  return signUp.requiredFields.includes(field) || signUp.optionalFields.includes(field);
}

function splitFullName(value: string) {
  const parts = value
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  const firstName = parts[0] ?? "";
  const lastName = parts.slice(1).join(" ") || firstName;

  return { firstName, lastName };
}

function formatSignUpField(field: string) {
  switch (field) {
    case "first_name":
      return "your first name";
    case "last_name":
      return "your last name";
    case "email_address":
      return "your email address";
    case "phone_number":
      return "your phone number";
    case "legal_accepted":
      return "legal acceptance";
    default:
      return field.replace(/_/g, " ");
  }
}

function isSupportedByCurrentSignUpUI(field: string): field is SupportedSignUpField {
  return ["email_address", "password", "first_name", "last_name", "legal_accepted"].includes(field);
}

function getUnsupportedRequiredFields(
  signUp: Pick<ReturnType<typeof useSignUp>["signUp"], "requiredFields">
) {
  return signUp.requiredFields.filter((field) => !isSupportedByCurrentSignUpUI(field));
}

function getUnsupportedRequirementsMessage(unsupportedFields: string[]) {
  if (unsupportedFields.length === 0) {
    return null;
  }

  const labels = unsupportedFields.map(formatSignUpField);
  return `This Clerk instance currently requires ${labels.join(", ")}, but LifePulse only supports email/password sign-up right now. In Clerk, check User & authentication > Phone and User model to make that field optional or disabled.`;
}

function getPendingSignUpRequirements(
  signUp: Pick<ReturnType<typeof useSignUp>["signUp"], "missingFields" | "unverifiedFields">
) {
  const missing = signUp.missingFields.map(formatSignUpField);
  const unverified = signUp.unverifiedFields.map(formatSignUpField);
  return [...missing, ...unverified].filter((value, index, all) => all.indexOf(value) === index);
}

function LocalSignUpScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { signUp } = useAuth();
  const { startOnboardingPlan, acceptPlanDraft } = useAppContext();
  const pendingHint = peekAuthBootstrapHint();
  const [name, setName] = useState(pendingHint?.name ?? "");
  const [email, setEmail] = useState(pendingHint?.email ?? "");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSignUp = async () => {
    try {
      setAuthError(null);
      await signUp(name.trim() || "LifePulse User", email.trim(), password);
      if (pendingHint?.planSeed) {
        const plan = await startOnboardingPlan(pendingHint.planSeed, "onboarding");
        await acceptPlanDraft(plan.id);
      }
      clearAuthBootstrapHint();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Try again.";
      setAuthError(message);
      Alert.alert("Sign-up failed", message);
    }
  };

  return (
    <ScreenShell
      testID={testIds.screen.authSignUp}
      title="Create your account"
      subtitle="Start with a clear view of your modules, your momentum, and what needs attention today."
    >
      <BrandLogo size={52} style={styles.brandLockup} />
      <AuthPurposeCard />
      <AuthNotice message={authError} tone="error" />
      <AppTextField testID={testIds.auth.name} label="Name" value={name} onChangeText={setName} />
      <AppTextField testID={testIds.auth.email} label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <AppTextField
        testID={testIds.auth.password}
        label="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        hint="Use at least 8 characters so your account is easy to return to."
      />

      <Pressable testID={testIds.auth.submitSignUp} onPress={handleSignUp} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
        <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>Create account</Text>
      </Pressable>

      <Pressable testID={testIds.auth.goToSignIn} onPress={() => navigation.navigate("SignIn")}>
        <Text style={[styles.link, { color: palette.primary }]}>Already have an account? Sign in</Text>
      </Pressable>
    </ScreenShell>
  );
}

function LiveSignUpScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { signUp, fetchStatus } = useSignUp();
  const pendingHint = peekAuthBootstrapHint();
  const [name, setName] = useState(pendingHint?.name ?? "");
  const [email, setEmail] = useState(pendingHint?.email ?? "");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showVerificationStep, setShowVerificationStep] = useState(false);

  const pendingEmailVerification =
    Boolean(signUp.emailAddress) && signUp.unverifiedFields.includes("email_address") && signUp.status !== "complete";

  useEffect(() => {
    if (pendingEmailVerification) {
      setShowVerificationStep(true);
    }
  }, [pendingEmailVerification]);

  const verificationEmail = useMemo(() => {
    const trimmedEmail = email.trim();
    return signUp.emailAddress ?? (trimmedEmail.length > 0 ? trimmedEmail : "your email");
  }, [email, signUp.emailAddress]);
  const scopedErrors = getFieldScopedErrors(authError);
  const unsupportedRequiredFields = useMemo(() => getUnsupportedRequiredFields(signUp), [signUp]);
  const needsLegalAcceptance = useMemo(() => supportsSignUpField(signUp, "legal_accepted"), [signUp]);
  const unsupportedRequirementsMessage = useMemo(
    () => getUnsupportedRequirementsMessage(unsupportedRequiredFields),
    [unsupportedRequiredFields]
  );

  const passwordFailedRules = useMemo(() => {
    const failedRules: PasswordRuleKey[] = [];

    if (!password) {
      return failedRules;
    }

    if (password.length < 8) {
      failedRules.push("min_length");
    }

    if (!/[a-z]/.test(password)) {
      failedRules.push("require_lowercase");
    }

    if (!/[A-Z]/.test(password)) {
      failedRules.push("require_uppercase");
    }

    if (!/\d/.test(password)) {
      failedRules.push("require_numbers");
    }

    if (!/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(password)) {
      failedRules.push("require_special_char");
    }

    return failedRules;
  }, [password]);

  const handleSignUp = async () => {
    try {
      setAuthError(null);
      setStatusMessage(null);

      if (unsupportedRequiredFields.length > 0) {
        setAuthError(getUnsupportedRequirementsMessage(unsupportedRequiredFields));
        return;
      }

      if (needsLegalAcceptance && !legalAccepted) {
        setAuthError("Accept the Terms of Service and Privacy Policy so Clerk can finish creating the account.");
        return;
      }

      const trimmedEmail = email.trim();
      const trimmedName = name.trim();
      const needsFirstName = supportsSignUpField(signUp, "first_name");
      const needsLastName = supportsSignUpField(signUp, "last_name");

      if ((needsFirstName || needsLastName) && trimmedName.length === 0) {
        setAuthError("Enter your name so Clerk can finish creating your account.");
        return;
      }

      const { firstName, lastName } = splitFullName(trimmedName);
      setAuthBootstrapHint({
        name: trimmedName || "LifePulse User",
        email: trimmedEmail,
        planSeed: pendingHint?.planSeed
      });

      if ((needsFirstName && firstName) || (needsLastName && lastName)) {
        const updateParams: Parameters<typeof signUp.update>[0] = {};

        if (needsFirstName && firstName) {
          updateParams.firstName = firstName;
        }

        if (needsLastName && lastName) {
          updateParams.lastName = lastName;
        }

        const updateResult = await signUp.update(updateParams);
        if (updateResult.error) {
          throw updateResult.error;
        }
      }

      const passwordResult = await signUp.password({
        emailAddress: trimmedEmail,
        password,
        legalAccepted: needsLegalAcceptance ? legalAccepted : undefined
      });

      if (passwordResult.error) {
        throw passwordResult.error;
      }

      const emailCodeResult = await signUp.verifications.sendEmailCode();
      if (emailCodeResult.error) {
        throw emailCodeResult.error;
      }

      setShowVerificationStep(true);
      setStatusMessage(`We sent a verification code to ${trimmedEmail}. Enter it below to finish creating your account.`);
    } catch (error) {
      clearAuthBootstrapHint();
      setAuthError(extractAuthErrorMessage(error, "We couldn't create your account. Try again."));
    }
  };

  const handleVerify = async () => {
    try {
      setAuthError(null);
      setStatusMessage(null);

      const verifyResult = await signUp.verifications.verifyEmailCode({ code: code.trim() });
      if (verifyResult.error) {
        throw verifyResult.error;
      }

      if (signUp.status !== "complete" || !signUp.createdSessionId) {
        if (unsupportedRequiredFields.length > 0) {
          throw new Error(getUnsupportedRequirementsMessage(unsupportedRequiredFields) ?? "Unsupported Clerk sign-up requirements.");
        }

        const pendingRequirements = getPendingSignUpRequirements(signUp);
        if (pendingRequirements.length > 0) {
          throw new Error(`You're almost done. Clerk still needs ${pendingRequirements.join(", ")} before the account can open.`);
        }

        throw new Error("Your email is verified, but Clerk has not finished creating the session yet.");
      }

      const finalizeResult = await signUp.finalize({
        navigate: () => undefined
      });
      if (finalizeResult.error) {
        throw finalizeResult.error;
      }
    } catch (error) {
      setAuthError(extractAuthErrorMessage(error, "We couldn't verify that code. Try again."));
    }
  };

  const handleResendCode = async () => {
    try {
      setAuthError(null);
      const resendResult = await signUp.verifications.sendEmailCode();
      if (resendResult.error) {
        throw resendResult.error;
      }

      setStatusMessage(`A fresh verification code is on its way to ${verificationEmail}.`);
    } catch (error) {
      setAuthError(extractAuthErrorMessage(error, "We couldn't send a new code. Try again."));
    }
  };

  const handleStartOver = async () => {
    clearAuthBootstrapHint();
    setAuthError(null);
    setStatusMessage(null);
    setCode("");
    setShowVerificationStep(false);
    await signUp.reset();
  };

  if (showVerificationStep) {
    return (
      <ScreenShell
        testID={testIds.screen.authSignUp}
        title="Check your inbox"
        subtitle={`Enter the verification code we sent to ${verificationEmail} so we can finish your LifePulse account.`}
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
          hint="Codes usually arrive within a few seconds."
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
      testID={testIds.screen.authSignUp}
      title="Create your account"
      subtitle="Set up your account, verify your email, and we’ll drop you into your starter modules."
    >
      <BrandLogo size={52} style={styles.brandLockup} />
      <AuthPurposeCard />
      <AuthNotice message={unsupportedRequirementsMessage} tone="error" />
      <AuthNotice message={scopedErrors.notice} tone="error" />
      <AppTextField testID={testIds.auth.name} label="Name" value={name} onChangeText={setName} />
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
        hint="Clerk will check this before it lets the account go live."
        error={scopedErrors.passwordError}
      />
      <PasswordChecklist password={password} failedRules={passwordFailedRules} />

      {needsLegalAcceptance ? (
        <Pressable
          onPress={() => setLegalAccepted((current) => !current)}
          style={[
            styles.legalRow,
            {
              backgroundColor: palette.card,
              borderColor: legalAccepted ? palette.primary : palette.border
            }
          ]}
        >
          <View
            style={[
              styles.legalCheckbox,
              {
                borderColor: legalAccepted ? palette.primary : palette.border,
                backgroundColor: legalAccepted ? palette.primary : "transparent"
              }
            ]}
          >
            {legalAccepted ? <Text style={[styles.legalCheckmark, { color: palette.textInverse }]}>✓</Text> : null}
          </View>
          <View style={styles.legalCopy}>
            <Text style={[styles.legalTitle, { color: palette.text }]}>I accept the Terms of Service and Privacy Policy</Text>
            <Text style={[styles.legalHint, { color: palette.textMuted }]}>
              Clerk requires this before it can open the account.
            </Text>
          </View>
        </Pressable>
      ) : null}

      <Pressable
        testID={testIds.auth.submitSignUp}
        onPress={handleSignUp}
        style={[styles.primaryButton, { backgroundColor: palette.primary, opacity: fetchStatus === "fetching" ? 0.6 : 1 }]}
      >
        <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>Continue to verification</Text>
      </Pressable>

      <Pressable testID={testIds.auth.goToSignIn} onPress={() => navigation.navigate("SignIn")}>
        <Text style={[styles.link, { color: palette.primary }]}>Already have an account? Sign in</Text>
      </Pressable>
    </ScreenShell>
  );
}

export function SignUpScreen(props: Props) {
  return isLiveBackendEnabled() ? <LiveSignUpScreen {...props} /> : <LocalSignUpScreen {...props} />;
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
  legalRow: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start"
  },
  legalCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1
  },
  legalCheckmark: {
    fontSize: 12,
    fontWeight: "700"
  },
  legalCopy: {
    flex: 1,
    gap: 4
  },
  legalTitle: {
    ...typography.bodyStrong
  },
  legalHint: {
    ...typography.caption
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
  }
});
