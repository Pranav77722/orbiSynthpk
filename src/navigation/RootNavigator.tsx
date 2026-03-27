/**
 * Root navigation for Orbisynth.
 *
 * Structure:
 *   RootStack
 *     ├── MainTabs (bottom-tab application shell)
 *     └── NewsDetail (full-screen article reader; tab bar hidden)
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Linking } from 'react-native';
import { NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';

import { COLORS, TYPOGRAPHY, colors, typography } from '@/theme';
import { STORAGE_KEYS } from '@/config';
import { getBool, setBool } from '@/persistence';

import HomeScreen from '@/screens/Home/HomeScreen';
import MapScreen from '@/screens/Map/MapScreen';
import FeedScreen from '@/screens/Feed/FeedScreen';
import NewsDetailScreen from '@/screens/Feed/NewsDetailScreen';
import CountriesScreen from '@/screens/Countries/CountriesScreen';
import CountryDetailScreen from '@/screens/CountryDetail/CountryDetailScreen';
import IntelligenceScreen from '@/screens/Intelligence/IntelligenceScreen';
import IntelModuleScreen from '@/screens/Intelligence/IntelModuleScreen';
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
  MapMain: { focusLat?: number; focusLon?: number; focusZoom?: number } | undefined;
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
  IntelModule: { moduleId: string };
  LiveWebcams: undefined;
  EscalationMonitor: undefined;
  InfrastructureCascade: undefined;
  EconomicWarfare: undefined;
  DisasterCascade: undefined;
  Predictions: undefined;
  MetalsAndMaterials: undefined;
  EnergyComplex: undefined;
  Markets: undefined;
  TradePolicy: undefined;
  SupplyChain: undefined;
  BtcTracker: undefined;
  EfcTracker: undefined;
  ClimateAnomalies: undefined;
  AirlineIntelligence: undefined;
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
  headerStyle: {
    backgroundColor: colors.navBackground,
  },
  headerTintColor: COLORS.textPrimary,
  headerTitleStyle: {
    color: colors.navActive,
    fontSize: 10,
    fontWeight: '500' as const,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
    fontFamily: typography.labelS.fontFamily,
  },
  contentStyle: { backgroundColor: colors.void },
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
      <IntelNav.Screen name="IntelModule" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="LiveWebcams" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="EscalationMonitor" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="InfrastructureCascade" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="EconomicWarfare" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="DisasterCascade" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="Predictions" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="MetalsAndMaterials" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="EnergyComplex" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="Markets" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="TradePolicy" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="SupplyChain" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="BtcTracker" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="EfcTracker" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="ClimateAnomalies" component={IntelModuleScreen} options={{ headerShown: false }} />
      <IntelNav.Screen name="AirlineIntelligence" component={IntelModuleScreen} options={{ headerShown: false }} />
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

type TabIconName = 'Home' | 'Map' | 'Feed' | 'Countries' | 'Intelligence' | 'Settings';

function TabSvgIcon({ name, color }: { name: TabIconName; color: string }) {
  const strokeWidth = 1.8;
  switch (name) {
    case 'Home':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path d="M4.5 10.5L12 4L19.5 10.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M7.5 10.5V19.5H16.5V10.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      );
    case 'Map':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={5} stroke={color} strokeWidth={strokeWidth} fill="none" />
          <Line x1={12} y1={2.5} x2={12} y2={6} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Line x1={12} y1={18} x2={12} y2={21.5} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Line x1={2.5} y1={12} x2={6} y2={12} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Line x1={18} y1={12} x2={21.5} y2={12} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        </Svg>
      );
    case 'Feed':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path d="M4 6.5H18" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M4 11.5H18" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M4 16.5H14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Circle cx={19.5} cy={6.5} r={2} stroke={color} strokeWidth={strokeWidth} fill="none" />
        </Svg>
      );
    case 'Countries':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={8} stroke={color} strokeWidth={strokeWidth} fill="none" />
          <Path d="M4 12H20" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M12 4C9.5 6.2 8 9 8 12C8 15 9.5 17.8 12 20" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" fill="none" />
          <Path d="M12 4C14.5 6.2 16 9 16 12C16 15 14.5 17.8 12 20" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" fill="none" />
        </Svg>
      );
    case 'Intelligence':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <G fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
            <Path d="M12 12L18.5 8.8" />
            <Circle cx={12} cy={12} r={2.2} />
            <Path d="M12 4.5A7.5 7.5 0 0 1 19.5 12" />
            <Path d="M12 7.5A4.5 4.5 0 0 1 16.5 12" />
          </G>
        </Svg>
      );
    case 'Settings':
      return (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d="M10 4.5h4l.7 2.1 2 .8 1.9-1.1 2.8 2.8-1.1 1.9.8 2 .9.3v4l-2.1.7-.8 2 1.1 1.9-2.8 2.8-1.9-1.1-2-.8-.7 2.1h-4l-.7-2.1-2-.8-1.9 1.1-2.8-2.8 1.1-1.9-.8-2-2.1-.7v-4l2.1-.7.8-2-1.1-1.9 2.8-2.8 1.9 1.1 2-.8z"
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle cx={12} cy={12} r={2.8} stroke={color} strokeWidth={strokeWidth} fill="none" />
        </Svg>
      );
    default:
      return null;
  }
}

type TabIconRenderProps = { focused: boolean };

function TabIcon({
  name,
  focused,
  pulseScale,
}: {
  name: TabIconName;
  focused: boolean;
  pulseScale: Animated.Value;
}) {
  const color = focused ? colors.navActive : colors.navInactive;
  return (
    <Animated.View style={[styles.tabIconWrap, { transform: [{ scale: pulseScale }] }]}>
      <TabSvgIcon name={name} color={color} />
      {focused ? <View style={styles.activeUnderline} /> : null}
    </Animated.View>
  );
}

function MainTabs() {
  const insets = useSafeAreaInsets();
  const pulseScales = useMemo(
    () => ({
      Home: new Animated.Value(1),
      Map: new Animated.Value(1),
      Feed: new Animated.Value(1),
      Countries: new Animated.Value(1),
      Intelligence: new Animated.Value(1),
      Settings: new Animated.Value(1),
    }),
    [],
  );
  const navIntroDoneRef = useRef<boolean>(getBool(STORAGE_KEYS.navIntroShown, false));

  useEffect(() => {
    if (navIntroDoneRef.current) {
      return;
    }

    const order: TabIconName[] = ['Home', 'Map', 'Feed', 'Countries', 'Intelligence', 'Settings'];
    const animations = order.map((name) =>
      Animated.sequence([
        Animated.timing(pulseScales[name], {
          toValue: 1.15,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseScales[name], {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]));

    Animated.stagger(100, animations).start(() => {
      setBool(STORAGE_KEYS.navIntroShown, true);
      navIntroDoneRef.current = true;
    });
  }, [pulseScales]);

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            paddingBottom: insets.bottom,
            height: 58 + insets.bottom,
          },
        ],
        tabBarItemStyle: styles.tabItem,
        tabBarActiveTintColor: colors.navActive,
        tabBarInactiveTintColor: colors.navInactive,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused }: TabIconRenderProps) => (
          <TabIcon
            name={route.name as TabIconName}
            focused={focused}
            pulseScale={pulseScales[route.name as TabIconName]}
          />
        ),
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
    backgroundColor: colors.navBackground,
    borderTopColor: colors.navBorder,
    borderTopWidth: 1,
    paddingTop: 2,
    height: 58,
  },
  tabItem: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
    minHeight: 44,
  },
  tabLabel: {
    fontFamily: typography.labelS.fontFamily,
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  tabIconWrap: {
    width: 24,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeUnderline: {
    position: 'absolute',
    top: 25,
    width: 20,
    height: 2,
    borderRadius: 2,
    backgroundColor: colors.navActive,
    shadowColor: colors.navActive,
    shadowRadius: 4,
    shadowOpacity: 0.6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
});
