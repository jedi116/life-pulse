import React from "react";
import { ScrollView, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { useAppTheme } from "../../hooks/useAppTheme";

interface ScreenShellProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
}

export function ScreenShell({ title, subtitle, children, footer, scroll = true, contentStyle }: ScreenShellProps) {
  const palette = useAppTheme();
  if (!scroll) {
    return (
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <View style={[styles.content, contentStyle]}>
          {title ? (
            <View style={styles.header}>
              <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
              {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
            </View>
          ) : null}
          {children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={[styles.content, contentStyle]}
    >
      {title ? (
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
        </View>
      ) : null}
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
  header: {
    gap: 4,
    marginBottom: 4
  },
  title: {
    fontSize: 28,
    fontWeight: "800"
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22
  },
  footer: {
    marginTop: 12
  }
});
