/**
 * React Native entry point.
 * AppRegistry.registerComponent must receive the appKey from app.json.
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import BackgroundFetch from 'react-native-background-fetch';
import { backgroundFetchHeadlessTask } from './src/services/background/backgroundRefreshService';
import { registerNotifeeRuntimeHandlers } from './src/services/notifications/notifeeService';

AppRegistry.registerComponent(appName, () => App);
BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);
registerNotifeeRuntimeHandlers();
