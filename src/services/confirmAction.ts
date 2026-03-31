import { Alert } from "react-native";

import { consumeConfirmResponse, isE2EEnabled } from "../lib/e2eRuntime";

export interface ConfirmOption {
  id: string;
  text: string;
  style?: "default" | "cancel" | "destructive";
}

export async function chooseConfirmation(actionId: string, title: string, message: string, options: ConfirmOption[]) {
  if (isE2EEnabled()) {
    const mockedChoice = consumeConfirmResponse(actionId);
    if (mockedChoice && options.some((option) => option.id === mockedChoice)) {
      return mockedChoice;
    }

    return options.find((option) => option.style === "cancel")?.id ?? null;
  }

  return new Promise<string | null>((resolve) => {
    let settled = false;
    const resolveOnce = (value: string | null) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };

    Alert.alert(
      title,
      message,
      options.map((option) => ({
        text: option.text,
        style: option.style,
        onPress: () => resolveOnce(option.id)
      })),
      {
        cancelable: true,
        onDismiss: () => resolveOnce(null)
      }
    );
  });
}
