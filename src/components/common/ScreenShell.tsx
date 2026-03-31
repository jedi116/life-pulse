import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "../../hooks/useAppTheme";
import { typography } from "../../lib/typography";
import { PulseRefreshIndicator } from "./PulseRefreshIndicator";

interface ScreenShellProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
  testID?: string;
  refreshing?: boolean;
  onRefresh?: () => Promise<void> | void;
  refreshLabel?: string;
}

export function ScreenShell({
  title,
  subtitle,
  children,
  footer,
  scroll = true,
  contentStyle,
  testID,
  refreshing = false,
  onRefresh,
  refreshLabel
}: ScreenShellProps) {
  const palette = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isCompactScreen = width < 390 || height < 780;
  const horizontalPadding = isCompactScreen ? 16 : 20;
  const verticalPadding = isCompactScreen ? 16 : 20;
  const contentGap = isCompactScreen ? 14 : 16;
  const safeTopPadding = insets.top + verticalPadding;
  const safeBottomPadding = Math.max(insets.bottom, 12) + verticalPadding;

  if (!scroll) {
    return (
      <View testID={testID} style={[styles.container, { backgroundColor: palette.background }]}>
        <View
          style={[
            styles.content,
            {
              paddingTop: safeTopPadding,
              paddingBottom: safeBottomPadding,
              paddingHorizontal: horizontalPadding,
              gap: contentGap
            },
            contentStyle
          ]}
        >
          {title ? (
            <View style={styles.header}>
              <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
              {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
            </View>
          ) : null}
          <PulseRefreshIndicator visible={refreshing} label={refreshLabel} />
          {children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      testID={testID}
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={[
        styles.content,
        styles.scrollContent,
        {
          paddingTop: safeTopPadding,
          paddingBottom: safeBottomPadding + 12,
          paddingHorizontal: horizontalPadding,
          gap: contentGap
        },
        contentStyle
      ]}
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={palette.primary}
            colors={[palette.primary]}
            progressBackgroundColor={palette.background}
          />
        ) : undefined
      }
    >
      {title ? (
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
        </View>
      ) : null}
      <PulseRefreshIndicator visible={refreshing} label={refreshLabel} />
      {children}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    padding: 20,
    gap: 16
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32
  },
  header: {
    gap: 4,
    marginBottom: 4
  },
  title: {
    ...typography.screenTitle,
    flexShrink: 1
  },
  subtitle: {
    ...typography.screenSubtitle,
    flexShrink: 1
  },
  footer: {
    marginTop: 12
  }
});
