import notifee, {
  AndroidImportance,
  EventType,
  type Event,
  type Notification,
} from '@notifee/react-native';
import { Linking } from 'react-native';
import { useSettingsStore } from '@/store/settingsStore';

const BREAKING_CHANNEL_ID = 'orbisynth-breaking-alerts';

export interface BreakingNotificationPayload {
  alertId: string;
  title: string;
  body: string;
}

export async function ensureBreakingChannel(): Promise<string> {
  return notifee.createChannel({
    id: BREAKING_CHANNEL_ID,
    name: 'Breaking Alerts',
    importance: AndroidImportance.HIGH,
    vibration: true,
    lights: true,
  });
}

export async function dispatchBreakingAlertNotification(
  payload: BreakingNotificationPayload,
): Promise<void> {
  const enabled = useSettingsStore.getState().enableBreakingNewsAlerts;
  if (!enabled) {
    return;
  }

  const channelId = await ensureBreakingChannel();
  await notifee.displayNotification({
    id: payload.alertId,
    title: payload.title,
    body: payload.body,
    android: {
      channelId,
      importance: AndroidImportance.HIGH,
      pressAction: {
        id: 'view-alert',
        launchActivity: 'default',
      },
      vibrationPattern: [300, 500],
      smallIcon: 'ic_launcher',
    },
    data: {
      alertId: payload.alertId,
      deepLink: `orbisynth://alert/${payload.alertId}`,
    },
  });
}

async function handleEvent(event: Event): Promise<void> {
  const { type, detail } = event;
  const notif = detail.notification as Notification | undefined;
  const deepLink = notif?.data?.deepLink;

  if (type === EventType.PRESS && deepLink) {
    await Linking.openURL(String(deepLink));
    return;
  }

  if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'mark-read' && notif?.id) {
    await notifee.cancelNotification(notif.id);
  }

  if (type === EventType.DISMISSED && notif?.id) {
    await notifee.cancelNotification(notif.id);
  }
}

let handlersRegistered = false;

export function registerNotifeeRuntimeHandlers(): void {
  if (handlersRegistered) {
    return;
  }
  handlersRegistered = true;
  notifee.onForegroundEvent((event) => {
    handleEvent(event).catch((error) => {
      console.error('[notifeeService] foreground handler failed', error);
    });
  });

  notifee.onBackgroundEvent(async (event) => {
    await handleEvent(event);
  });
}
