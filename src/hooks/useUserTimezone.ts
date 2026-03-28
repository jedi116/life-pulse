export function useUserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

