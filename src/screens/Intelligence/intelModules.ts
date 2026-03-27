export type IntelligenceModuleId =
  | 'liveWebcams'
  | 'escalationMonitor'
  | 'infrastructureCascade'
  | 'economicWarfare'
  | 'disasterCascade'
  | 'predictions'
  | 'metalsMaterials'
  | 'energyComplex'
  | 'markets'
  | 'tradePolicy'
  | 'supplyChain'
  | 'cryptoTracker'
  | 'efcTracker'
  | 'climateAnomalies'
  | 'airlineIntelligence';

export type IntelligenceModuleDefinition = {
  id: IntelligenceModuleId;
  title: string;
  subtitle: string;
  icon: string;
  route:
    | 'LiveWebcams'
    | 'EscalationMonitor'
    | 'InfrastructureCascade'
    | 'EconomicWarfare'
    | 'DisasterCascade'
    | 'Predictions'
    | 'MetalsAndMaterials'
    | 'EnergyComplex'
    | 'Markets'
    | 'TradePolicy'
    | 'SupplyChain'
    | 'BtcTracker'
    | 'EfcTracker'
    | 'ClimateAnomalies'
    | 'AirlineIntelligence';
};

export const INTELLIGENCE_MODULES: IntelligenceModuleDefinition[] = [
  { id: 'liveWebcams', title: 'Live Webcams', subtitle: 'Geo-tagged live watchpoints', icon: '📷', route: 'LiveWebcams' },
  { id: 'escalationMonitor', title: 'Escalation Monitor', subtitle: 'Regional escalation trajectories', icon: '📈', route: 'EscalationMonitor' },
  { id: 'infrastructureCascade', title: 'Infrastructure Cascade', subtitle: 'Interdependency and cascade risk', icon: '🏗', route: 'InfrastructureCascade' },
  { id: 'economicWarfare', title: 'Economic Warfare', subtitle: 'Sanctions and coercion watch', icon: '💱', route: 'EconomicWarfare' },
  { id: 'disasterCascade', title: 'Disaster Cascade', subtitle: 'Hazard and secondary impact chains', icon: '🌪', route: 'DisasterCascade' },
  { id: 'predictions', title: 'Predictions', subtitle: 'Risk forecasts and confidence bands', icon: '🔮', route: 'Predictions' },
  { id: 'metalsMaterials', title: 'Metals & Materials', subtitle: 'Critical minerals and price pressure', icon: '⛏️', route: 'MetalsAndMaterials' },
  { id: 'energyComplex', title: 'Energy Complex', subtitle: 'Oil, gas, LNG and flow signals', icon: '🛢', route: 'EnergyComplex' },
  { id: 'markets', title: 'Markets', subtitle: 'Cross-asset risk and momentum', icon: '📊', route: 'Markets' },
  { id: 'tradePolicy', title: 'Trade Policy', subtitle: 'Tariffs, controls and disputes', icon: '⚖️', route: 'TradePolicy' },
  { id: 'supplyChain', title: 'Supply Chain', subtitle: 'Routes, congestion and chokepoints', icon: '🚢', route: 'SupplyChain' },
  { id: 'cryptoTracker', title: 'BTC/Crypto Tracker', subtitle: 'Crypto pricing and stress links', icon: '₿', route: 'BtcTracker' },
  { id: 'efcTracker', title: 'EFC Tracker', subtitle: 'Economic-financial-currency stress', icon: '🏦', route: 'EfcTracker' },
  { id: 'climateAnomalies', title: 'Climate Anomalies', subtitle: 'Climate risk and conflict overlays', icon: '🌡', route: 'ClimateAnomalies' },
  { id: 'airlineIntelligence', title: 'Airline Intelligence', subtitle: 'Airspace disruption insights', icon: '✈️', route: 'AirlineIntelligence' },
];

export const INTELLIGENCE_MODULE_BY_ID = INTELLIGENCE_MODULES.reduce<Record<string, IntelligenceModuleDefinition>>(
  (acc, module) => {
    acc[module.id] = module;
    return acc;
  },
  {},
);

export const INTELLIGENCE_MODULE_ID_BY_ROUTE = INTELLIGENCE_MODULES.reduce<Record<string, IntelligenceModuleId>>(
  (acc, module) => {
    acc[module.route] = module.id;
    return acc;
  },
  {},
);
