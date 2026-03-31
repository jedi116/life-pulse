import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAppTheme } from "../hooks/useAppTheme";
import { hasSeenAuthOnboarding } from "../lib/authOnboarding";
import { OnboardingScreen } from "../screens/auth/OnboardingScreen";
import { SignInScreen } from "../screens/auth/SignInScreen";
import { SignUpScreen } from "../screens/auth/SignUpScreen";
import type { AuthStackParamList } from "../types/navigation";

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  const palette = useAppTheme();
  const [isReady, setIsReady] = useState(false);
  const [initialRouteName, setInitialRouteName] = useState<keyof AuthStackParamList>("SignIn");

  useEffect(() => {
    let isMounted = true;

    void hasSeenAuthOnboarding()
      .then((seenOnboarding) => {
        if (!isMounted) {
          return;
        }

        setInitialRouteName(seenOnboarding ? "SignIn" : "Onboarding");
        setIsReady(true);
      })
      .catch(() => {
        if (!isMounted) {
          return;
        }

        setInitialRouteName("Onboarding");
        setIsReady(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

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

  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}
