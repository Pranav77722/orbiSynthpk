/**
 * Market data row component.
 * Used in the markets card on the Home screen and the Markets detail screen.
 */

import React, { memo } from 'react';
import type { MarketData } from '@/types';
import { MarketRow as UIMarketRow } from '@/components/ui/MarketRow';

interface MarketRowProps {
  item: MarketData;
}

function MarketRowComponent({ item }: MarketRowProps) {
  return <UIMarketRow item={item} />;
}

export const MarketRow = memo(MarketRowComponent);
