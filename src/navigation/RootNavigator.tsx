/**
 * Root navigation for Orbisynth.
 *
 * Structure:
 *   RootStack
 *     ├── MainTabs (bottom-tab application shell)
 *     └── NewsDetail (full-screen article reader; tab bar hidden)
 */

import React from 'react';
import { Linking } from 'react-native';
import { NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, TYPOGRAPHY, colors, radius, typography } from '@/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { useVariantTheme } from '@/theme/variant';

import HomeScreen from '@/screens/Home/HomeScreen';
import MapScreen from '@/screens/Map/MapScreen';
import FeedScreen from '@/screens/Feed/FeedScreen';
import NewsDetailScreen from '@/screens/Feed/NewsDetailScreen';
import CountriesScreen from '@/screens/Countries/CountriesScreen';
import CountryDetailScreen from '@/screens/CountryDetail/CountryDetailScreen';
import IntelligenceScreen from '@/screens/Intelligence/IntelligenceScreen';
import SettingsScreen from '@/screens/Settings/SettingsScreen';

export type NewsDetailParams = {
  link: string;
  title: string;
  source?: string;
};

export type HomeStackParamList = {
  HomeMain: undefined;
  CountryDetail: { countryCode: string };
};

export type MapStackParamList = {
  MapMain: undefined;
  CountryDetail: { countryCode: string };
};

export type FeedStackParamList = {
  FeedMain: { category?: string; alertId?: string };
};

export type CountriesStackParamList = {
  CountriesMain: undefined;
  CountryDetail: { countryCode: string };
};

export type IntelligenceStackParamList = {
  IntelligenceMain: { panelId?: string } | undefined;
  CountryDetail: { countryCode: string };
};

export type SettingsStackParamList = {
  SettingsMain: undefined;
};

export type TabParamList = {
  Home: undefined;
  Map: undefined;
  Feed: undefined;
  Countries: undefined;
  Intelligence: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  NewsDetail: NewsDetailParams;
};

const RootNav = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const HomeNav = createNativeStackNavigator<HomeStackParamList>();
const MapNav = createNativeStackNavigator<MapStackParamList>();
const FeedNav = createNativeStackNavigator<FeedStackParamList>();
const CountriesNav = createNativeStackNavigator<CountriesStackParamList>();
const IntelNav = createNativeStackNavigator<IntelligenceStackParamList>();
const SettingsNav = createNativeStackNavigator<SettingsStackParamList>();

const STACK_SCREEN_OPTIONS = {
  headerStyle: { backgroundColor: COLORS.bgSecondary },
  headerTintColor: COLORS.textPrimary,
  headerTitleStyle: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.base,
    fontWeight: TYPOGRAPHY.semibold,
  },
  contentStyle: { backgroundColor: COLORS.bgPrimary },
};

const DEEP_LINK_PREFIXES = ['orbisynth://'];

const normalizeIncomingUrl = (url: string): string => {
  if (url.includes('orbisynth://alert/')) {
    const alertId = url.split('orbisynth://alert/')[1]?.split('?')[0] ?? '';
    return `orbisynth://feed/all?alertId=${encodeURIComponent(alertId)}`;
  }
  return url;
};

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: DEEP_LINK_PREFIXES,
  config: {
    screens: {
      MainTabs: {
        screens: {
          Home: 'home',
          Map: 'map',
          Feed: {
            screens: {
              FeedMain: {
                path: 'feed/:category?',
                parse: {
                  category: (value: string) => value || 'all',
                  alertId: (value: string) => value,
                },
              },
            },
          },
          Countries: 'countries',
          Intelligence: {
            screens: {
              IntelligenceMain: {
                path: 'intelligence/:panelId?',
                parse: {
                  panelId: (value: string) => value,
                },
              },
            },
          },
          Settings: 'settings',
        },
      },
      NewsDetail: {
        path: 'article',
        parse: {
          link: (value: string) => decodeURIComponent(value),
          title: (value: string) => decodeURIComponent(value),
          source: (value: string) => decodeURIComponent(value),
        },
      },
    },
  },
  async getInitialURL() {
    const incoming = await Linking.getInitialURL();
    return incoming ? normalizeIncomingUrl(incoming) : null;
  },
  subscribe(listener) {
    const sub = Linking.addEventListener('url', ({ url }) => {
      listener(normalizeIncomingUrl(url));
    });
    return () => {
      sub.remove();
    };
  },
};

function HomeStack() {
  return (
    <HomeNav.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <HomeNav.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />
      <HomeNav.Screen name="CountryDetail" component={CountryDetailScreen} options={{ title: 'Country Intel' }} />
    </HomeNav.Navigator>
  );
}

function MapStack() {
  return (
    <MapNav.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <MapNav.Screen name="MapMain" component={MapScreen} options={{ headerShown: false }} />
      <MapNav.Screen name="CountryDetail" component={CountryDetailScreen} options={{ title: 'Country Intel' }} />
    </MapNav.Navigator>
  );
}

function FeedStack() {
  return (
    <FeedNav.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <FeedNav.Screen name="FeedMain" component={FeedScreen} options={{ headerShown: false }} />
    </FeedNav.Navigator>
  );
}

function CountriesStack() {
  return (
    <CountriesNav.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <CountriesNav.Screen name="CountriesMain" component={CountriesScreen} options={{ headerShown: false }} />
      <CountriesNav.Screen name="CountryDetail" component={CountryDetailScreen} options={{ title: 'Country Intel' }} />
    </CountriesNav.Navigator>
  );
}

function IntelligenceStack() {
  return (
    <IntelNav.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <IntelNav.Screen name="IntelligenceMain" component={IntelligenceScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="CountryDetail" component={CountryDetailScreen} options={{ title: 'Country Intel' }} />
    </IntelNav.Navigator>
  );
}

function SettingsStack() {
  return (
    <SettingsNav.Navigator screenOptions={STACK_SCREEN_OPTIONS}>
      <SettingsNav.Screen name="SettingsMain" component={SettingsScreen} options={{ headerShown: false }} />
    </SettingsNav.Navigator>
  );
}

function TabIcon({ label, focused, color }: { label: string; focused: boolean; color: string }) {
  const icons: Record<string, string> = {
    Home: '⌂',
    Map: '🗺',
    Feed: '📰',
    Countries: '🏛',
    Intelligence: '📡',
    Settings: '⚙',
  };
  const iconColor = focused ? color : colors.textMuted;
  const iconOpacity = focused ? 1 : 0.85;
  const activePillStyle = focused ? [styles.activePill, { backgroundColor: `${color}26` }] : null;
  const activeUnderlineStyle = focused ? [styles.activeUnderline, { backgroundColor: color }] : null;
  return (
    <View style={styles.tabIconWrap}>
      {activePillStyle ? <View style={activePillStyle} /> : null}
      <Text style={[styles.tabIcon, { color: iconColor, opacity: iconOpacity }]}>
        {icons[label] ?? '·'}
      </Text>
      {activeUnderlineStyle ? <View style={activeUnderlineStyle} /> : null}
    </View>
  );
}

type TabIconRenderProps = { focused: boolean; color: string };

function createTabIconRenderer(label: keyof TabParamList) {
  return ({ focused, color }: TabIconRenderProps) => (
    <TabIcon label={label} focused={focused} color={color} />
  );
}

const TAB_ICON_RENDERERS: Record<keyof TabParamList, (props: TabIconRenderProps) => React.ReactNode> = {
  Home: createTabIconRenderer('Home'),
  Map: createTabIconRenderer('Map'),
  Feed: createTabIconRenderer('Feed'),
  Countries: createTabIconRenderer('Countries'),
  Intelligence: createTabIconRenderer('Intelligence'),
  Settings: createTabIconRenderer('Settings'),
};

function MainTabs() {
  const variant = useSettingsStore((s) => s.variant);
  const theme = useVariantTheme(variant);
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            paddingBottom: Math.max(insets.bottom, 6),
            height: 58 + Math.max(insets.bottom, 6),
          },
        ],
        tabBarItemStyle: styles.tabItem,
        tabBarActiveTintColor: theme.tabBarActive,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: TAB_ICON_RENDERERS[route.name as keyof TabParamList],
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} options={{ title: 'Home' }} />
      <Tab.Screen name="Map" component={MapStack} options={{ title: 'Map' }} />
      <Tab.Screen name="Feed" component={FeedStack} options={{ title: 'Feed' }} />
      <Tab.Screen name="Countries" component={CountriesStack} options={{ title: 'Countries' }} />
      <Tab.Screen name="Intelligence" component={IntelligenceStack} options={{ title: 'Intel' }} />
      <Tab.Screen name="Settings" component={SettingsStack} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <NavigationContainer linking={linking}>
      <RootNav.Navigator screenOptions={{ headerShown: false }}>
        <RootNav.Screen name="MainTabs" component={MainTabs} />
        <RootNav.Screen
          name="NewsDetail"
          component={NewsDetailScreen}
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
      </RootNav.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.void,
    borderTopColor: colors.ash,
    borderTopWidth: 1,
    paddingBottom: 6,
    paddingTop: 6,
    height: 64,
  },
  tabItem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabLabel: {
    ...typography.labelS,
    marginTop: 2,
  },
  tabIconWrap: {
    width: 44,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePill: {
    position: 'absolute',
    width: 44,
    height: 36,
    borderRadius: 12,
  },
  tabIcon: {
    fontSize: 22,
  },
  activeUnderline: {
    position: 'absolute',
    bottom: -8,
    width: 16,
    height: 2,
    borderRadius: radius.full,
  },
});
