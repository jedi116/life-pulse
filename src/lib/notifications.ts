import * as Notifications from "expo-notifications";

import type { ModuleConfig } from "../types";

export interface ReminderConfigWithModule {
  id: string;
  moduleId: string;
  moduleName: string;
  time: string;
  days: number[];
  message: string;
  enabled: boolean;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function requestNotificationPermissions() {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }

  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

export async function cancelReminder(reminderId: string) {
  for (let day = 0; day < 7; day += 1) {
    await Notifications.cancelScheduledNotificationAsync(`${reminderId}_day${day}`);
  }
}

export async function scheduleModuleReminders(reminders: ReminderConfigWithModule[]) {
  for (const reminder of reminders) {
    if (!reminder.enabled) {
      await cancelReminder(reminder.id);
      continue;
    }

    const [hours, minutes] = reminder.time.split(":").map(Number);
    const daysToSchedule = reminder.days.length === 0 ? [0, 1, 2, 3, 4, 5, 6] : reminder.days;

    for (const day of daysToSchedule) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${reminder.id}_day${day}`,
        content: {
          title: reminder.moduleName,
          body: reminder.message,
          data: {
            moduleId: reminder.moduleId,
            action: "log"
          },
          sound: true
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: day + 1,
          hour: hours,
          minute: minutes
        }
      });
    }
  }
}

export async function syncAllReminders(modules: ModuleConfig[]) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const reminders = modules.flatMap((module) =>
    module.reminders.map((reminder) => ({
      ...reminder,
      moduleId: module.id,
      moduleName: module.name
    }))
  );

  await scheduleModuleReminders(reminders);
}
