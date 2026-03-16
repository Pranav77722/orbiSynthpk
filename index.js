/**
 * React Native entry point.
 * AppRegistry.registerComponent must receive the appKey from app.json.
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
