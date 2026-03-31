interface ClerkErrorShape {
  message?: string;
  longMessage?: string;
  errors?: ClerkErrorShape[];
  error?: unknown;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function maybeParseJson(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function collectMessages(value: unknown): string[] {
  if (!value) {
    return [];
  }

  if (typeof value === "string") {
    const parsed = maybeParseJson(value);
    if (parsed !== value) {
      return collectMessages(parsed);
    }

    return value.trim().length > 0 ? [value.trim()] : [];
  }

  if (value instanceof Error) {
    const nestedMessages = collectMessages(value.message);
    return nestedMessages.length > 0 ? nestedMessages : ["Something went wrong."];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => collectMessages(item));
  }

  if (!isObject(value)) {
    return [];
  }

  const typed = value as ClerkErrorShape;
  const directMessages = [typed.longMessage, typed.message].filter((message): message is string => Boolean(message && message.trim()));
  const nestedErrors = typed.errors ? collectMessages(typed.errors) : [];
  const nestedError = typed.error ? collectMessages(typed.error) : [];

  return [...directMessages, ...nestedErrors, ...nestedError];
}

export function extractAuthErrorMessages(error: unknown, fallback: string) {
  const messages = collectMessages(error)
    .map((message) => message.trim())
    .filter((message, index, all) => message.length > 0 && all.indexOf(message) === index);

  if (messages.length === 0) {
    return [fallback];
  }

  const normalizedMessages = messages.map((message) => {
    const normalized = message.toLowerCase();
    if (normalized.includes("captcha") || normalized.includes("bot sign-up protection")) {
      return "Clerk bot protection blocked this sign-up. For a mobile-first app, disable bot sign-up protection in Clerk > Attack protection and try again.";
    }

    if (normalized.includes("json parse") || normalized.includes("unexpected token")) {
      return "Clerk returned an unreadable response. Reload the app and try again. If it keeps happening, double-check your Clerk sign-up settings for required fields like legal acceptance, username, or phone.";
    }

    return message;
  });

  return normalizedMessages;
}

export function extractAuthErrorMessage(error: unknown, fallback: string) {
  return extractAuthErrorMessages(error, fallback)[0];
}
