import React, { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AppTextField } from "../../components/common/TextField";
import { ScreenShell } from "../../components/common/ScreenShell";
import { useAppContext } from "../../contexts/AppContext";
import { LIFE_AREA_CARDS, getQuestionStepsForArea } from "../../coaching/goalPlanning";
import type { OnboardingAreaResponse, OnboardingPlanSeed } from "../../coaching/contracts";
import { useAppTheme } from "../../hooks/useAppTheme";
import { clearAuthBootstrapHint, setAuthBootstrapHint } from "../../lib/authBootstrap";
import { markAuthOnboardingSeen } from "../../lib/authOnboarding";
import { testIds } from "../../lib/testIds";
import { typography } from "../../lib/typography";
import type { LifeArea } from "../../types";
import type { AuthStackParamList } from "../../types/navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "Onboarding">;

type OnboardingStage = "areas" | "questions" | "priority" | "profile" | "review";

type AreaDraftMap = Partial<Record<LifeArea, Partial<OnboardingAreaResponse>>>;

const MAX_AREAS = 5;

function stepValueKey(stepId: "focus" | "detail" | "timeline" | "commitment") {
  switch (stepId) {
    case "focus":
      return { key: "focusKey", label: "focusLabel" } as const;
    case "detail":
      return { key: "detailKey", label: "detailLabel" } as const;
    case "timeline":
      return { key: "timelineKey", label: "timelineLabel" } as const;
    case "commitment":
    default:
      return { key: "commitmentKey", label: "commitmentLabel" } as const;
  }
}

function buildAreaResponse(lifeArea: LifeArea, draft: Partial<OnboardingAreaResponse>): OnboardingAreaResponse {
  const card = LIFE_AREA_CARDS.find((item) => item.lifeArea === lifeArea);
  if (!card || !draft.focusKey || !draft.focusLabel) {
    throw new Error("Onboarding area is incomplete.");
  }

  const summaryParts = [
    draft.focusLabel,
    draft.detailLabel,
    draft.timelineLabel,
    draft.commitmentLabel,
    draft.customText
  ].filter(Boolean);

  return {
    lifeArea,
    icon: draft.icon ?? card.icon,
    label: draft.label ?? card.label,
    summary: summaryParts.join(" • "),
    focusKey: draft.focusKey,
    focusLabel: draft.focusLabel,
    detailKey: draft.detailKey,
    detailLabel: draft.detailLabel,
    timelineKey: draft.timelineKey,
    timelineLabel: draft.timelineLabel,
    commitmentKey: draft.commitmentKey,
    commitmentLabel: draft.commitmentLabel,
    customText: draft.customText
  };
}

export function OnboardingScreen({ navigation }: Props) {
  const palette = useAppTheme();
  const { width } = useWindowDimensions();
  const { startOnboardingPlan } = useAppContext();
  const isCompactScreen = width < 390;
  const isVeryCompactScreen = width < 360;
  const [stage, setStage] = useState<OnboardingStage>("areas");
  const [selectedAreas, setSelectedAreas] = useState<LifeArea[]>([]);
  const [areaDrafts, setAreaDrafts] = useState<AreaDraftMap>({});
  const [areaIndex, setAreaIndex] = useState(0);
  const [profile, setProfile] = useState({
    name: "",
    wakeTime: "06:30",
    bedTime: "23:00",
    faithBackground: ""
  });
  const [planDraft, setPlanDraft] = useState<Awaited<ReturnType<typeof startOnboardingPlan>> | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const orderedAreaCards = useMemo(
    () => selectedAreas.map((lifeArea) => LIFE_AREA_CARDS.find((item) => item.lifeArea === lifeArea)).filter(Boolean),
    [selectedAreas]
  );
  const currentAreaCard = orderedAreaCards[areaIndex] ?? null;
  const currentAreaDraft = currentAreaCard ? areaDrafts[currentAreaCard.lifeArea] ?? {} : {};
  const currentQuestionSteps = useMemo(
    () => (currentAreaCard ? getQuestionStepsForArea(currentAreaCard.lifeArea, currentAreaDraft.focusKey) : []),
    [currentAreaCard, currentAreaDraft.focusKey]
  );
  const currentStepIndex = useMemo(() => {
    if (!currentAreaCard) {
      return -1;
    }

    return currentQuestionSteps.findIndex((step) => {
      const field = stepValueKey(step.id);
      return !currentAreaDraft[field.key];
    });
  }, [currentAreaCard, currentAreaDraft, currentQuestionSteps]);
  const currentStep = currentStepIndex >= 0 ? currentQuestionSteps[currentStepIndex] : null;

  const toggleArea = (lifeArea: LifeArea) => {
    setSelectedAreas((current) => {
      if (current.includes(lifeArea)) {
        return current.filter((item) => item !== lifeArea);
      }

      if (current.length >= MAX_AREAS) {
        return current;
      }

      return [...current, lifeArea];
    });
  };

  const updateCurrentAreaDraft = (updates: Partial<OnboardingAreaResponse>) => {
    if (!currentAreaCard) {
      return;
    }

    setAreaDrafts((current) => ({
      ...current,
      [currentAreaCard.lifeArea]: {
        ...current[currentAreaCard.lifeArea],
        icon: currentAreaCard.icon,
        label: currentAreaCard.label,
        ...updates
      }
    }));
  };

  const moveArea = (index: number, direction: -1 | 1) => {
    setSelectedAreas((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);
      return next;
    });
  };

  const buildSeed = (): OnboardingPlanSeed => ({
    selectedAreas: selectedAreas.map((lifeArea) => buildAreaResponse(lifeArea, areaDrafts[lifeArea] ?? {})),
    priorityOrder: selectedAreas,
    profile: {
      name: profile.name.trim() || "LifePulse Builder",
      wakeTime: profile.wakeTime,
      bedTime: profile.bedTime,
      faithBackground: profile.faithBackground.trim() || undefined
    }
  });

  const goToProfileReview = async () => {
    try {
      setIsGeneratingPlan(true);
      const nextPlan = await startOnboardingPlan(buildSeed(), "onboarding");
      setPlanDraft(nextPlan);
      setStage("review");
    } catch (error) {
      Alert.alert("Unable to build your plan", error instanceof Error ? error.message : "Try again.");
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handlePrimary = async () => {
    if (stage === "areas") {
      if (selectedAreas.length === 0) {
        Alert.alert("Pick at least one area", "Choose the life areas you want LifePulse to help you build.");
        return;
      }

      setAreaIndex(0);
      setStage("questions");
      return;
    }

    if (stage === "questions") {
      if (!currentAreaCard || !currentStep) {
        if (areaIndex < orderedAreaCards.length - 1) {
          setAreaIndex((current) => current + 1);
        } else {
          setStage("priority");
        }
        return;
      }

      const field = stepValueKey(currentStep.id);
      const selectedKey = currentAreaDraft[field.key];
      const needsCustomText =
        currentAreaCard.lifeArea === "custom" || selectedKey === "custom";

      if (!selectedKey) {
        Alert.alert("Answer this step", "Choose the option that fits best before moving on.");
        return;
      }

      if (needsCustomText && !currentAreaDraft.customText?.trim()) {
        Alert.alert("Add your custom note", "Give this area a short custom description so the plan can feel personal.");
        return;
      }

      const hasAnotherUnansweredStep = currentQuestionSteps.some((step, index) => {
        if (index <= currentStepIndex) {
          return false;
        }

        const nextField = stepValueKey(step.id);
        return !currentAreaDraft[nextField.key];
      });

      if (hasAnotherUnansweredStep) {
        setAreaDrafts((current) => ({ ...current }));
        return;
      }

      if (areaIndex < orderedAreaCards.length - 1) {
        setAreaIndex((current) => current + 1);
      } else {
        setStage("priority");
      }
      return;
    }

    if (stage === "priority") {
      setStage("profile");
      return;
    }

    if (stage === "profile") {
      if (!profile.name.trim()) {
        Alert.alert("Add your name", "A name helps the coach make the plan feel personal from day one.");
        return;
      }

      if (!profile.wakeTime.trim() || !profile.bedTime.trim()) {
        Alert.alert("Add your wake and sleep times", "Those times are used to suggest reminder windows.");
        return;
      }

      await goToProfileReview();
      return;
    }

    if (stage === "review") {
      const seed = buildSeed();
      setAuthBootstrapHint({
        name: seed.profile.name,
        planSeed: seed
      });
      await markAuthOnboardingSeen();
      navigation.replace("SignUp");
    }
  };

  const handleBack = () => {
    if (stage === "areas") {
      return;
    }

    if (stage === "questions") {
      if (currentStepIndex > 0) {
        const previousStep = currentQuestionSteps[currentStepIndex - 1];
        const field = stepValueKey(previousStep.id);
        updateCurrentAreaDraft({
          [field.key]: undefined,
          [field.label]: undefined
        });
        return;
      }

      if (areaIndex > 0) {
        setAreaIndex((current) => current - 1);
        return;
      }

      setStage("areas");
      return;
    }

    if (stage === "priority") {
      setStage("questions");
      setAreaIndex(Math.max(orderedAreaCards.length - 1, 0));
      return;
    }

    if (stage === "profile") {
      setStage("priority");
      return;
    }

    if (stage === "review") {
      setStage("profile");
      return;
    }
  };

  const stepTitle = useMemo(() => {
    switch (stage) {
      case "areas":
        return "What do you want to work on?";
      case "questions":
        return currentAreaCard ? `${currentAreaCard.icon} ${currentAreaCard.label}` : "Tell us about your goal";
      case "priority":
        return "Rank your priorities";
      case "profile":
        return "Quick profile";
      case "review":
        return "Your starting plan";
      default:
        return "Onboarding";
    }
  }, [currentAreaCard, stage]);

  const stepSubtitle = useMemo(() => {
    switch (stage) {
      case "areas":
        return "Pick up to five life areas. We will shape everything else around these.";
      case "questions":
        return currentStep?.prompt ?? "Finish this area and we will move to the next one.";
      case "priority":
        return "Your top goal gets the strongest attention from the coach and reminders.";
      case "profile":
        return "A few details help the plan fit your actual day.";
      case "review":
        return "This is your first draft. You can refine it later, but it should already feel like your life.";
      default:
        return "";
    }
  }, [currentStep?.prompt, stage]);

  const primaryLabel = useMemo(() => {
    switch (stage) {
      case "areas":
        return "Continue";
      case "questions":
        return currentStep ? "Save answer" : areaIndex < orderedAreaCards.length - 1 ? "Next area" : "Set priorities";
      case "priority":
        return "Set profile";
      case "profile":
        return isGeneratingPlan ? "Building plan..." : "Generate my plan";
      case "review":
        return "Create account with this plan";
      default:
        return "Continue";
    }
  }, [areaIndex, currentStep, isGeneratingPlan, orderedAreaCards.length, stage]);
  const requiresCustomText = useMemo(() => {
    if (!currentAreaCard || !currentStep) {
      return false;
    }

    const selectedKey = currentAreaDraft[stepValueKey(currentStep.id).key];
    return currentAreaCard.lifeArea === "custom" || selectedKey === "custom";
  }, [currentAreaCard, currentAreaDraft, currentStep]);
  const canContinue = useMemo(() => {
    switch (stage) {
      case "areas":
        return selectedAreas.length > 0;
      case "questions":
        if (!currentStep) {
          return true;
        }

        return Boolean(
          currentAreaDraft[stepValueKey(currentStep.id).key] &&
            (!requiresCustomText || currentAreaDraft.customText?.trim())
        );
      case "priority":
        return selectedAreas.length > 0;
      case "profile":
        return Boolean(profile.name.trim() && profile.wakeTime.trim() && profile.bedTime.trim()) && !isGeneratingPlan;
      case "review":
        return Boolean(planDraft) && !isGeneratingPlan;
      default:
        return true;
    }
  }, [
    currentAreaDraft,
    currentStep,
    isGeneratingPlan,
    planDraft,
    profile.bedTime,
    profile.name,
    profile.wakeTime,
    requiresCustomText,
    selectedAreas.length,
    stage
  ]);

  return (
    <ScreenShell
      testID={testIds.screen.authOnboarding}
      title={stepTitle}
      subtitle={stepSubtitle}
      footer={
        <View style={styles.footerStack}>
          <Pressable
            testID={stage === "review" ? testIds.auth.onboardingCreateAccount : testIds.auth.onboardingNext}
            accessibilityRole="button"
            onPress={() => void handlePrimary()}
            disabled={!canContinue}
            style={[
              styles.primaryButton,
              {
                backgroundColor: canContinue ? palette.primary : palette.border
              }
            ]}
          >
            <Text style={[styles.primaryButtonLabel, { color: canContinue ? palette.textInverse : palette.textMuted }]}>
              {primaryLabel}
            </Text>
          </Pressable>

          <View style={[styles.footerRow, isVeryCompactScreen ? styles.footerRowCompact : null]}>
            <Pressable testID={testIds.auth.onboardingBack} accessibilityRole="button" onPress={handleBack}>
              <Text style={[styles.footerLink, { color: palette.textMuted }]}>{stage === "areas" ? " " : "Back"}</Text>
            </Pressable>
            <Pressable
              testID={testIds.auth.onboardingSignIn}
              accessibilityRole="button"
              onPress={async () => {
                clearAuthBootstrapHint();
                await markAuthOnboardingSeen();
                navigation.replace("SignIn");
              }}
            >
              <Text style={[styles.footerLink, { color: palette.primary }]}>I already have an account</Text>
            </Pressable>
          </View>
        </View>
      }
    >
      {stage === "areas" ? (
        <View style={styles.stack}>
          <View style={[styles.progressCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.progressTitle, { color: palette.text }]}>
              {selectedAreas.length} of {MAX_AREAS} areas selected
            </Text>
            <Text style={[styles.progressMeta, { color: palette.textMuted }]}>
              Start with the few areas that matter most right now. You can add more later.
            </Text>
          </View>
          <View style={styles.grid}>
            {LIFE_AREA_CARDS.map((card) => {
              const isSelected = selectedAreas.includes(card.lifeArea);
              const isDisabled = !isSelected && selectedAreas.length >= MAX_AREAS;

              return (
                <Pressable
                  key={card.lifeArea}
                  accessibilityRole="button"
                  onPress={() => toggleArea(card.lifeArea)}
                  disabled={isDisabled}
                  style={[
                    styles.areaCard,
                    isCompactScreen ? styles.areaCardCompact : null,
                    isVeryCompactScreen ? styles.areaCardFullWidth : null,
                    {
                      backgroundColor: isSelected ? palette.primarySubtle : palette.card,
                      borderColor: isSelected ? palette.primary : palette.border,
                      opacity: isDisabled ? 0.45 : 1
                    }
                  ]}
                >
                  <Text style={styles.areaIcon}>{card.icon}</Text>
                  <Text style={[styles.areaTitle, { color: palette.text }]}>{card.label}</Text>
                  <Text style={[styles.areaBlurb, { color: palette.textMuted }]}>{card.blurb}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {stage === "questions" && currentAreaCard ? (
        <View style={styles.stack}>
          <View style={[styles.progressCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.progressTitle, { color: palette.text }]}>
              Area {areaIndex + 1} of {orderedAreaCards.length}
            </Text>
            <Text style={[styles.progressMeta, { color: palette.textMuted }]}>
              {currentQuestionSteps.filter((step) => {
                const field = stepValueKey(step.id);
                return Boolean(currentAreaDraft[field.key]);
              }).length} / {currentQuestionSteps.length} answered
            </Text>
          </View>

          {currentStep ? (
            <View style={styles.optionStack}>
              {currentStep.options.map((option) => {
                const field = stepValueKey(currentStep.id);
                const isSelected = currentAreaDraft[field.key] === option.key;

                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="button"
                    onPress={() =>
                      updateCurrentAreaDraft({
                        [field.key]: option.key,
                        [field.label]: option.label
                      })
                    }
                    style={[
                      styles.optionCard,
                      isCompactScreen ? styles.optionCardCompact : null,
                      {
                        backgroundColor: isSelected ? palette.primarySubtle : palette.card,
                        borderColor: isSelected ? palette.primary : palette.border
                      }
                    ]}
                  >
                    <Text style={[styles.optionLabel, { color: palette.text }]}>{option.label}</Text>
                    {option.description ? <Text style={[styles.optionMeta, { color: palette.textMuted }]}>{option.description}</Text> : null}
                  </Pressable>
                );
              })}
              {(currentAreaCard.lifeArea === "custom" || currentAreaDraft[stepValueKey(currentStep.id).key] === "custom") ? (
                <AppTextField
                  label="Custom note"
                  value={currentAreaDraft.customText ?? ""}
                  onChangeText={(value) => updateCurrentAreaDraft({ customText: value })}
                  placeholder="Describe what you want to build here"
                />
              ) : null}
            </View>
          ) : (
            <View style={[styles.progressCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.progressTitle, { color: palette.text }]}>This area is complete.</Text>
              <Text style={[styles.progressMeta, { color: palette.textMuted }]}>
                Move forward and we&apos;ll use these answers to shape the plan.
              </Text>
            </View>
          )}
        </View>
      ) : null}

      {stage === "priority" ? (
        <View style={styles.stack}>
          {orderedAreaCards.map((card, index) => {
            if (!card) {
              return null;
            }

            const summary = areaDrafts[card.lifeArea];
            return (
              <View
                key={card.lifeArea}
                style={[
                  styles.priorityCard,
                  isVeryCompactScreen ? styles.priorityCardCompact : null,
                  { backgroundColor: palette.card, borderColor: palette.border }
                ]}
              >
                <View style={styles.priorityCopy}>
                  <Text style={[styles.priorityTitle, { color: palette.text }]}>
                    {index + 1}. {card.icon} {summary?.focusLabel ?? card.label}
                  </Text>
                  <Text style={[styles.priorityMeta, { color: palette.textMuted }]}>
                    {[summary?.detailLabel, summary?.timelineLabel, summary?.commitmentLabel].filter(Boolean).join(" • ")}
                  </Text>
                </View>
                <View style={[styles.priorityActions, isVeryCompactScreen ? styles.priorityActionsCompact : null]}>
                  <Pressable accessibilityRole="button" onPress={() => moveArea(index, -1)} disabled={index === 0}>
                    <Text style={[styles.priorityLink, { color: index === 0 ? palette.textTertiary : palette.primary }]}>Up</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => moveArea(index, 1)} disabled={index === orderedAreaCards.length - 1}>
                    <Text style={[styles.priorityLink, { color: index === orderedAreaCards.length - 1 ? palette.textTertiary : palette.primary }]}>Down</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {stage === "profile" ? (
        <View style={styles.stack}>
          <AppTextField
            label="Your name"
            value={profile.name}
            onChangeText={(value) => setProfile((current) => ({ ...current, name: value }))}
            placeholder="Yididia"
          />
          <AppTextField
            label="Wake-up time"
            value={profile.wakeTime}
            onChangeText={(value) => setProfile((current) => ({ ...current, wakeTime: value }))}
            placeholder="06:30"
            hint="Use 24-hour format like 06:30"
          />
          <AppTextField
            label="Bed time"
            value={profile.bedTime}
            onChangeText={(value) => setProfile((current) => ({ ...current, bedTime: value }))}
            placeholder="23:00"
            hint="Use 24-hour format like 23:00"
          />
          <AppTextField
            label="Faith background (optional)"
            value={profile.faithBackground}
            onChangeText={(value) => setProfile((current) => ({ ...current, faithBackground: value }))}
            placeholder="Christian, exploring, prefer not to say..."
          />
        </View>
      ) : null}

      {stage === "review" ? (
        <View style={styles.stack}>
          {planDraft ? (
            <>
              <View style={[styles.reviewHero, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={[styles.reviewEyebrow, { color: palette.primaryText }]}>Plan ready</Text>
                <Text style={[styles.reviewTitle, { color: palette.text }]}>{planDraft.title}</Text>
                <Text style={[styles.reviewBody, { color: palette.textMuted }]}>{planDraft.summary}</Text>
              </View>
              {planDraft.modules.map((modulePlan) => (
                <View
                  key={`${modulePlan.lifeArea}_${modulePlan.goalTitle}`}
                  style={[
                    styles.reviewCard,
                    isCompactScreen ? styles.reviewCardCompact : null,
                    { backgroundColor: palette.card, borderColor: palette.border }
                  ]}
                >
                  <Text style={[styles.reviewCardTitle, { color: palette.text }]}>
                    {modulePlan.moduleDraft.icon} {modulePlan.moduleDraft.name}
                  </Text>
                  <Text style={[styles.reviewCardBody, { color: palette.textMuted }]}>
                    Tracking {modulePlan.moduleDraft.fields.slice(0, 4).map((field) => field.label.toLowerCase()).join(", ")}
                  </Text>
                  <Text style={[styles.reviewCardMeta, { color: palette.primaryText }]}>
                    {modulePlan.reminderSummary.join(" • ")}
                  </Text>
                </View>
              ))}
            </>
          ) : (
            <View style={[styles.reviewHero, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.reviewTitle, { color: palette.text }]}>Still building your plan...</Text>
              <Text style={[styles.reviewBody, { color: palette.textMuted }]}>
                Give it a second and we&apos;ll turn your answers into a starting system.
              </Text>
            </View>
          )}
        </View>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  footerStack: {
    gap: 12
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  footerRowCompact: {
    flexWrap: "wrap",
    alignItems: "center"
  },
  footerLink: {
    ...typography.secondaryStrong
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18
  },
  primaryButtonLabel: {
    ...typography.button
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  areaCard: {
    width: "48%",
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 8
  },
  areaCardCompact: {
    padding: 14
  },
  areaCardFullWidth: {
    width: "100%"
  },
  areaIcon: {
    fontSize: 22
  },
  areaTitle: {
    ...typography.cardTitle
  },
  areaBlurb: {
    ...typography.secondary
  },
  stack: {
    gap: 12
  },
  progressCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 4
  },
  progressTitle: {
    ...typography.bodyStrong
  },
  progressMeta: {
    ...typography.secondary
  },
  optionStack: {
    gap: 10
  },
  optionCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 4
  },
  optionCardCompact: {
    padding: 13
  },
  optionLabel: {
    ...typography.bodyStrong
  },
  optionMeta: {
    ...typography.secondary
  },
  priorityCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12
  },
  priorityCardCompact: {
    flexDirection: "column"
  },
  priorityCopy: {
    flex: 1,
    gap: 4
  },
  priorityTitle: {
    ...typography.bodyStrong
  },
  priorityMeta: {
    ...typography.secondary
  },
  priorityActions: {
    justifyContent: "center",
    gap: 8
  },
  priorityActionsCompact: {
    flexDirection: "row",
    justifyContent: "flex-start"
  },
  priorityLink: {
    ...typography.secondaryStrong
  },
  reviewHero: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 8
  },
  reviewEyebrow: {
    ...typography.chip,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  reviewTitle: {
    ...typography.sectionTitle
  },
  reviewBody: {
    ...typography.body
  },
  reviewCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 6
  },
  reviewCardCompact: {
    padding: 13
  },
  reviewCardTitle: {
    ...typography.bodyStrong
  },
  reviewCardBody: {
    ...typography.secondary
  },
  reviewCardMeta: {
    ...typography.caption
  }
});
