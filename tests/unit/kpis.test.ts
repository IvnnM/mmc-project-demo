import { describe, expect, it } from 'vitest';
import type { Delivery } from '../../src/types/entities';
import {
  calculateDeliveryProgress,
  calculateOutstanding,
} from '../../src/utils/kpis';

describe('project KPI calculations', () => {
  it('calculates outstanding as contract amount minus ABC', () => {
    expect(
      calculateOutstanding({ contractAmount: 1_000_000, abc: 800_000 }),
    ).toBe(200_000);
  });

  it('calculates delivery progress from Delivered and Confirmed deliveries', () => {
    const deliveries: Array<Pick<Delivery, 'status'>> = [
      { status: 'Delivered' },
      { status: 'Confirmed' },
      { status: 'Pending' },
      { status: 'In Transit' },
    ];

    expect(calculateDeliveryProgress(deliveries)).toBe(50);
    expect(calculateDeliveryProgress([])).toBe(0);
  });

  it('does not decrease progress when a Delivered delivery becomes Confirmed', () => {
    const deliveries: Array<Pick<Delivery, 'status'>> = [
      { status: 'Pending' },
      { status: 'Pending' },
      { status: 'Pending' },
      { status: 'Pending' },
    ];
    expect(calculateDeliveryProgress(deliveries)).toBe(0);

    deliveries[0] = { status: 'Delivered' };
    expect(calculateDeliveryProgress(deliveries)).toBe(25);

    deliveries[0] = { status: 'Confirmed' };
    expect(calculateDeliveryProgress(deliveries)).toBe(25);
  });
});
