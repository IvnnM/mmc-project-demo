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

  it('calculates delivery progress from Out for Delivery and Confirmed deliveries', () => {
    const deliveries: Array<Pick<Delivery, 'status'>> = [
      { status: 'Out for Delivery' },
      { status: 'Confirmed' },
      { status: 'Pending' },
      { status: 'At Warehouse' },
    ];

    expect(calculateDeliveryProgress(deliveries)).toBe(50);
    expect(calculateDeliveryProgress([])).toBe(0);
  });

  it('does not decrease progress when an Out for Delivery delivery becomes Confirmed', () => {
    const deliveries: Array<Pick<Delivery, 'status'>> = [
      { status: 'Pending' },
      { status: 'Pending' },
      { status: 'Pending' },
      { status: 'Pending' },
    ];
    expect(calculateDeliveryProgress(deliveries)).toBe(0);

    deliveries[0] = { status: 'Out for Delivery' };
    expect(calculateDeliveryProgress(deliveries)).toBe(25);

    deliveries[0] = { status: 'Confirmed' };
    expect(calculateDeliveryProgress(deliveries)).toBe(25);
  });
});
