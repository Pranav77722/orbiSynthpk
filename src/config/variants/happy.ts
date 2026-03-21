import type { VariantConfig } from '@/types';

export const happyVariantConfig: VariantConfig = {
  key: 'happy',
  displayName: 'GOOD NEWS',
  emoji: '✨',
  accentColor: '#F43F5E',
  defaultMapLayers: ['renewableInstallations', 'speciesRecovery', 'positiveEvents', 'happiness', 'kindness'],
  hiddenMapLayers: ['bases', 'nuclear', 'conflicts', 'flights', 'vessels'],
  defaultPanels: [
    'goodNewsBrief',
    'humanProgress',
    'conservationWins',
    'renewableEnergy',
    'scienceBreakthroughs',
    'globalGiving',
    'peaceDeals',
    'healthProgress',
  ],
  feedCategories: ['positive-news', 'science', 'health', 'environment', 'philanthropy', 'development'],
  aiSystemPrompt:
    'You are an optimistic global development analyst. Focus exclusively on human progress, scientific achievements, environmental conservation, renewable energy milestones, diplomatic breakthroughs, and acts of international solidarity. Never focus on conflict, crisis, or negative events.',
  aiPromptFocus: 'Highlight measurable progress, practical outcomes, and replicable positive interventions.',
  marketTickers: ['CLEAN_ENERGY_ETF', 'ESG', 'SOLAR', 'WIND'],
  searchSources: ['news', 'science', 'countries', 'map'],
  enabledFeatures: ['aiBrief', 'mapLayers', 'alerts', 'positiveOnly'],
};
