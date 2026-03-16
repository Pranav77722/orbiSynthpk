/**
 * App root — composes providers around the navigation container.
 *
 * AppProviders wraps: QueryClientProvider, GestureHandlerRootView,
 * SafeAreaProvider, i18n initialisation, and the API client sync effect.
 */

import React from 'react';
import { AppProviders } from '@/app/AppProviders';
import RootNavigator from '@/navigation/RootNavigator';

export default function App() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
