
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.appOwnership === "expo";

export type LocalNotificationInput = {
  title: string;
  body: string;
  data?: Record<string, string>;
  date: Date;
};

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false
    })
  });
}

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android" || isExpoGo) return;

  await Notifications.setNotificationChannelAsync("reminders", {
    name: "Reminders",
    description: "Bill, budget and savings reminders",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#3157D5",
    sound: "default"
  });
}

export async function hasNotificationPermission(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

export async function hasExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== "android" || isExpoGo) return true;

  const { granted } = await Notifications.getExactAlarmPermissionsAsync();
  return granted;
}

export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== "android" || isExpoGo) return true;

  const { granted } = await Notifications.requestExactAlarmPermissionsAsync();
  return granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();

  if (current.granted) {
    await configureNotificationChannel();
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  if (!requested.granted) return false;

  await configureNotificationChannel();
  return true;
}

export async function scheduleLocalNotification(
  input: LocalNotificationInput
): Promise<string> {
  if (input.date.getTime() <= Date.now()) {
    throw new Error("Notification date must be in the future.");
  }

  if (!(await requestNotificationPermission())) {
    throw new Error("Notification permission was not granted.");
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: input.title,
      body: input.body,
      data: input.data ?? {},
      sound: "default"
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: input.date,
      ...(Platform.OS === "android" && !isExpoGo ? { channelId: "reminders" } : {})
    }
  });
}


export async function sendLocalNotificationNow(input: {
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<string> {
  if (!(await requestNotificationPermission())) {
    throw new Error("Notification permission was not granted.");
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: input.title,
      body: input.body,
      data: input.data ?? {},
      sound: "default"
    },
    trigger: null
  });
}


export async function cancelNotification(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function cancelNotifications(ids: string[]): Promise<void> {
  await Promise.all(ids.map(cancelNotification));
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function getScheduledNotifications() {
  return Notifications.getAllScheduledNotificationsAsync();
}

export async function getPresentedNotifications() {
  return Notifications.getPresentedNotificationsAsync();
}