import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAppTheme } from "../hooks/useAppTheme";
import { useConnectivity } from "../hooks/useConnectivity";
import { useAuth } from "../hooks/useAuth";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabNavigator } from "./MainTabNavigator";
import { linking } from "./linking";
import type { RootStackParamList } from "../types/navigation";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { isReady, isAuthenticated, blockingError, signOut } = useAuth();
  const palette = useAppTheme();
  useConnectivity();

  if (blockingError) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.background,
          padding: 24,
          gap: 16
        }}
      >
        <Text
          style={{
            color: palette.text,
            fontSize: 24,
            fontWeight: "800",
            textAlign: "center"
          }}
        >
          Auth setup is incomplete
        </Text>
        <Text
          style={{
            color: palette.textMuted,
            fontSize: 15,
            lineHeight: 22,
            textAlign: "center",
            maxWidth: 420
          }}
        >
          {blockingError}
        </Text>
        <Pressable
          onPress={() => {
            void signOut();
          }}
          style={{
            backgroundColor: palette.primary,
            paddingHorizontal: 18,
            paddingVertical: 12,
            borderRadius: 16
          }}
        >
          <Text style={{ color: palette.textInverse, fontSize: 15, fontWeight: "700" }}>Sign out and retry</Text>
        </Pressable>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.background
        }}
      >
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  const theme = palette.isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: palette.background,
          card: palette.card,
          border: palette.border,
          primary: palette.primary,
          text: palette.text
        }
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: palette.background,
          card: palette.card,
          border: palette.border,
          primary: palette.primary,
          text: palette.text
        }
      };

  return (
    <NavigationContainer linking={linking as never} theme={theme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="Main" component={MainTabNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
