import BackgroundFetch, { type HeadlessEvent } from 'react-native-background-fetch';
import { useSettingsStore } from '@/store/settingsStore';
import { fetchAllNews, isBreakingAlert } from '@/services/news/newsService';
import { dispatchBreakingAlertNotification } from '@/services/notifications/notifeeService';

const BACKGROUND_TASK_ID = 'orbisynth.background.refresh';
let configured = false;

async function runBackgroundRefreshTask(): Promise<void> {
  const settings = useSettingsStore.getState();
  if (!settings.enableBackgroundRefresh) {
    return;
  }

  const digest = await fetchAllNews(settings.variant, settings.language);
  if (!settings.enableBreakingNewsAlerts) {
    return;
  }

  const breaking = digest.items.find((item) => isBreakingAlert(item));
  if (!breaking) {
    return;
  }

  const alertId = breaking.id ?? breaking.link;
  await dispatchBreakingAlertNotification({
    alertId,
    title: breaking.title,
    body: `${breaking.source}${breaking.locationName ? ` · ${breaking.locationName}` : ''}`,
  });
}

export async function configureBackgroundFetchRuntime(): Promise<void> {
  if (configured) {
    return;
  }
  await BackgroundFetch.configure(
    {
      minimumFetchInterval: 15,
      stopOnTerminate: false,
      startOnBoot: true,
      enableHeadless: true,
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
    },
    async (taskId: string) => {
      try {
        await runBackgroundRefreshTask();
      } finally {
        BackgroundFetch.finish(taskId);
      }
    },
    async (taskId: string) => {
      BackgroundFetch.finish(taskId);
    },
  );

  await BackgroundFetch.scheduleTask({
    taskId: BACKGROUND_TASK_ID,
    delay: 15 * 60 * 1000,
    periodic: true,
    stopOnTerminate: false,
    enableHeadless: true,
    requiresNetworkConnectivity: true,
  });
  configured = true;
}

export async function backgroundFetchHeadlessTask(event: HeadlessEvent): Promise<void> {
  const { taskId, timeout } = event;
  if (timeout) {
    BackgroundFetch.finish(taskId);
    return;
  }

  try {
    await runBackgroundRefreshTask();
  } finally {
    BackgroundFetch.finish(taskId);
  }
}
