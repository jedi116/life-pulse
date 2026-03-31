import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { OnboardingScene } from "../../components/auth/OnboardingScene";
import { BrandLogo } from "../../components/common/BrandLogo";
import { ScreenShell } from "../../components/common/ScreenShell";
import { useAppTheme } from "../../hooks/useAppTheme";
import { usePressScale } from "../../hooks/usePressScale";
import { markAuthOnboardingSeen } from "../../lib/authOnboarding";
import { withAlpha } from "../../lib/theme";
import { testIds } from "../../lib/testIds";
import { typography } from "../../lib/typography";
import { triggerImpactHaptic, triggerSelectionHaptic } from "../../services/haptics";
import type { AuthStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "Onboarding">;

type OnboardingSlide = {
  eyebrow: string;
  title: string;
  body: string;
  accentLabel: string;
  bullets: string[];
  preview: "pulse" | "quick_log" | "trends";
  cta: string;
};

const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    eyebrow: "Life in focus",
    title: "See your habits, health, growth, and spiritual life in one calm place.",
    body:
      "LifePulse is a modular accountability app. You create the areas you care about, score them consistently, and stop guessing how your life is actually going.",
    accentLabel: "Daily pulse",
    bullets: [
      "Starter modules for body, knowledge, and spiritual life",
      "A clear life score that updates with your real behavior",
      "A calmer alternative to scattered notes and habit apps"
    ],
    preview: "pulse",
    cta: "See logging"
  },
  {
    eyebrow: "Fast logging",
    title: "Check in quickly instead of turning self-improvement into admin work.",
    body:
      "Log booleans, counters, notes, ratings, reminders, photos, and more with fast entry flows built to keep the habit alive.",
    accentLabel: "10-second check-ins",
    bullets: [
      "Quick log from the dashboard when you just need to record today",
      "Custom modules and fields that match your actual routines",
      "Strict mode and reminders when you want more discipline"
    ],
    preview: "quick_log",
    cta: "See trends"
  },
  {
    eyebrow: "Momentum",
    title: "Spot streaks and trend changes before a good week turns into drift.",
    body:
      "Use trends, streaks, and contribution-style history to notice what is improving, what is flat, and where to push next.",
    accentLabel: "Patterns over guesswork",
    bullets: [
      "Daily and weekly trend views for each module and field",
      "Visible streaks that make consistency feel tangible",
      "A dashboard that tells you what needs attention today"
    ],
    preview: "trends",
    cta: "Start with LifePulse"
  }
];

export function OnboardingScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { width, height } = useWindowDimensions();
  const [stepIndex, setStepIndex] = useState(0);
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateX = useRef(new Animated.Value(20)).current;
  const orbOne = useRef(new Animated.Value(0)).current;
  const orbTwo = useRef(new Animated.Value(0)).current;
  const { scaleStyle: nextScaleStyle, onPressIn: onNextIn, onPressOut: onNextOut } = usePressScale(0.97);
  const { scaleStyle: finalScaleStyle, onPressIn: onFinalIn, onPressOut: onFinalOut } = usePressScale(0.97);

  const isCompactScreen = width < 390 || height < 780;
  const isLastStep = stepIndex === ONBOARDING_SLIDES.length - 1;
  const currentSlide = ONBOARDING_SLIDES[stepIndex];

  useEffect(() => {
    const animateOrb = (value: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true
          })
        ])
      );

    const animationOne = animateOrb(orbOne, 4200);
    const animationTwo = animateOrb(orbTwo, 5200);
    animationOne.start();
    animationTwo.start();

    return () => {
      animationOne.stop();
      animationTwo.stop();
      orbOne.setValue(0);
      orbTwo.setValue(0);
    };
  }, [orbOne, orbTwo]);

  useEffect(() => {
    contentOpacity.setValue(0);
    contentTranslateX.setValue(20);

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.spring(contentTranslateX, {
        toValue: 0,
        speed: 16,
        bounciness: 7,
        useNativeDriver: true
      })
    ]).start();
  }, [contentOpacity, contentTranslateX, stepIndex]);

  const orbOneStyle = useMemo(
    () => ({
      transform: [
        {
          translateY: orbOne.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -18]
          })
        },
        {
          translateX: orbOne.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 12]
          })
        },
        {
          scale: orbOne.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.08]
          })
        }
      ]
    }),
    [orbOne]
  );

  const orbTwoStyle = useMemo(
    () => ({
      transform: [
        {
          translateY: orbTwo.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 16]
          })
        },
        {
          translateX: orbTwo.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -10]
          })
        },
        {
          scale: orbTwo.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.12]
          })
        }
      ]
    }),
    [orbTwo]
  );

  const continueTo = async (target: "SignIn" | "SignUp") => {
    await triggerImpactHaptic("light");
    await markAuthOnboardingSeen();
    navigation.replace(target);
  };

  const handleNext = async () => {
    if (isLastStep) {
      return;
    }

    await triggerSelectionHaptic();
    setStepIndex((current) => Math.min(current + 1, ONBOARDING_SLIDES.length - 1));
  };

  const handleBack = async () => {
    if (stepIndex === 0) {
      return;
    }

    await triggerSelectionHaptic();
    setStepIndex((current) => Math.max(current - 1, 0));
  };

  return (
    <ScreenShell
      testID={testIds.screen.authOnboarding}
      scroll={false}
      contentStyle={styles.shellContent}
    >
      <View
        style={[
          styles.canvas,
          isCompactScreen ? styles.canvasCompact : null
        ]}
      >
        <Animated.View style={[styles.orb, styles.orbOne, orbOneStyle, { backgroundColor: withAlpha(palette.primary, 0.18) }]} />
        <Animated.View style={[styles.orb, styles.orbTwo, orbTwoStyle, { backgroundColor: withAlpha(palette.secondary, 0.16) }]} />

        <View style={[styles.topMeta, isCompactScreen ? styles.topMetaCompact : null]}>
          <View style={[styles.stepPill, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.stepPillText, { color: palette.textMuted }]}>
              {String(stepIndex + 1).padStart(2, "0")} / {String(ONBOARDING_SLIDES.length).padStart(2, "0")}
            </Text>
          </View>
          <BrandLogo compact size={isCompactScreen ? 34 : 38} />
        </View>

        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={styles.contentScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.contentWrap,
              isCompactScreen ? styles.contentWrapCompact : null,
              {
                opacity: contentOpacity,
                transform: [{ translateX: contentTranslateX }]
              }
            ]}
          >
            <View style={[styles.copyBlock, isCompactScreen ? styles.copyBlockCompact : null]}>
              <Text style={[styles.eyebrow, { color: palette.secondaryText }]}>{currentSlide.eyebrow}</Text>
              <Text style={[styles.title, isCompactScreen ? styles.titleCompact : null, { color: palette.text }]}>{currentSlide.title}</Text>
              <Text style={[styles.body, isCompactScreen ? styles.bodyCompact : null, { color: palette.textMuted }]}>{currentSlide.body}</Text>
            </View>

            <View
              style={[
                styles.featurePanel,
                isCompactScreen ? styles.featurePanelCompact : null,
                { backgroundColor: palette.card, borderColor: palette.border }
              ]}
            >
              <View style={styles.featurePanelHeader}>
                <Text style={[styles.featurePanelLabel, { color: palette.primary }]}>{currentSlide.accentLabel}</Text>
                <View style={styles.progressDots}>
                  {ONBOARDING_SLIDES.map((_, index) => (
                    <View
                      key={`dot-${index}`}
                      style={[
                        styles.progressDot,
                        {
                          backgroundColor: index === stepIndex ? palette.primary : palette.border,
                          width: index === stepIndex ? 24 : 8
                        }
                      ]}
                    />
                  ))}
                </View>
              </View>

              <OnboardingScene variant={currentSlide.preview} compact={isCompactScreen} />

              <View style={[styles.bulletList, isCompactScreen ? styles.bulletListCompact : null]}>
                {currentSlide.bullets.map((bullet) => (
                  <View
                    key={bullet}
                    style={[
                      styles.bulletCard,
                      isCompactScreen ? styles.bulletCardCompact : null,
                      {
                        backgroundColor: withAlpha(palette.primary, 0.08),
                        borderColor: withAlpha(palette.primary, 0.16)
                      }
                    ]}
                  >
                    <View style={styles.bulletRow}>
                      <View style={[styles.bulletDot, { backgroundColor: palette.primary }]} />
                      <Text style={[styles.bulletText, { color: palette.text }]}>{bullet}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {!isLastStep ? (
          <View style={[styles.footerRow, isCompactScreen ? styles.footerRowCompact : null]}>
            <Pressable
              testID={testIds.auth.onboardingBack}
              onPress={() => void handleBack()}
              style={[
                styles.ghostButton,
                {
                  borderColor: palette.border,
                  backgroundColor: stepIndex === 0 ? "transparent" : palette.card,
                  opacity: stepIndex === 0 ? 0.45 : 1
                }
              ]}
              disabled={stepIndex === 0}
            >
              <Text style={[styles.ghostLabel, { color: stepIndex === 0 ? palette.textTertiary : palette.text }]}>Back</Text>
            </Pressable>

            <Animated.View style={[styles.nextButtonWrap, nextScaleStyle]}>
              <Pressable
                testID={testIds.auth.onboardingNext}
                onPress={() => void handleNext()}
                onPressIn={onNextIn}
                onPressOut={onNextOut}
                style={[styles.primaryButton, { backgroundColor: palette.primary }]}
              >
                <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>{currentSlide.cta}</Text>
              </Pressable>
            </Animated.View>
          </View>
        ) : (
          <View style={styles.footerStack}>
            <Animated.View style={[styles.finalButtonWrap, finalScaleStyle]}>
              <Pressable
                testID={testIds.auth.onboardingCreateAccount}
                onPress={() => void continueTo("SignUp")}
                onPressIn={onFinalIn}
                onPressOut={onFinalOut}
                style={[styles.primaryButton, { backgroundColor: palette.primary }]}
              >
                <Text style={[styles.primaryLabel, { color: palette.textInverse }]}>Create account</Text>
              </Pressable>
            </Animated.View>

            <Pressable
              testID={testIds.auth.onboardingSignIn}
              onPress={() => void continueTo("SignIn")}
              style={[styles.secondaryButton, { borderColor: palette.border, backgroundColor: palette.card }]}
            >
              <Text style={[styles.secondaryLabel, { color: palette.text }]}>I already have an account</Text>
            </Pressable>

            <Pressable testID={testIds.auth.onboardingBack} onPress={() => void handleBack()}>
              <Text style={[styles.backLink, { color: palette.primary }]}>Back</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  shellContent: {
    flexGrow: 1
  },
  canvas: {
    flex: 1,
    overflow: "hidden",
    gap: 16
  },
  canvasCompact: {
    overflow: "visible",
    gap: 14
  },
  orb: {
    position: "absolute",
    borderRadius: 999
  },
  orbOne: {
    width: 220,
    height: 220,
    top: -60,
    right: -70
  },
  orbTwo: {
    width: 180,
    height: 180,
    bottom: 120,
    left: -50
  },
  topMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  topMetaCompact: {
    marginBottom: 4
  },
  stepPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  stepPillText: {
    ...typography.chip
  },
  contentScroll: {
    flex: 1
  },
  contentScrollContent: {
    flexGrow: 1,
    paddingBottom: 12
  },
  contentWrap: {
    gap: 20,
    paddingBottom: 12
  },
  contentWrapCompact: {
    gap: 14,
    paddingBottom: 8
  },
  copyBlock: {
    gap: 10
  },
  copyBlockCompact: {
    gap: 8
  },
  eyebrow: {
    ...typography.chip,
    letterSpacing: 1.2,
    textTransform: "uppercase"
  },
  title: {
    ...typography.screenTitle
  },
  titleCompact: {
    fontSize: 24,
    lineHeight: 28
  },
  body: {
    ...typography.body
  },
  bodyCompact: {
    fontSize: 12,
    lineHeight: 17
  },
  featurePanel: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 18,
    gap: 18
  },
  featurePanelCompact: {
    borderRadius: 24,
    padding: 12,
    gap: 10
  },
  featurePanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  featurePanelLabel: {
    ...typography.secondaryStrong
  },
  progressDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  progressDot: {
    height: 8,
    borderRadius: 999
  },
  bulletList: {
    gap: 10
  },
  bulletListCompact: {
    gap: 6
  },
  bulletCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  bulletCardCompact: {
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginTop: 6
  },
  bulletText: {
    ...typography.secondary,
    flex: 1
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 8
  },
  footerRowCompact: {
    paddingTop: 0,
    gap: 10
  },
  footerStack: {
    gap: 12,
    paddingTop: 8
  },
  nextButtonWrap: {
    flex: 1
  },
  finalButtonWrap: {
    width: "100%"
  },
  ghostButton: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 15,
    alignItems: "center"
  },
  ghostLabel: {
    ...typography.button
  },
  primaryButton: {
    width: "100%",
    borderRadius: 18,
    paddingVertical: 15,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center"
  },
  primaryLabel: {
    ...typography.button
  },
  secondaryButton: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 15,
    alignItems: "center"
  },
  secondaryLabel: {
    ...typography.button
  },
  backLink: {
    ...typography.secondaryStrong,
    textAlign: "center"
  }
});
