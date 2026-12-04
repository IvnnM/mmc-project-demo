import type { Delivery, Project } from '../types/entities';

export function calculateOutstanding(
  project: Pick<Project, 'contractAmount' | 'abc'>,
): number {
  return project.contractAmount - project.abc;
}

export function calculateDeliveryProgress(
  deliveries: ReadonlyArray<Pick<Delivery, 'status'>>,
): number {
  if (deliveries.length === 0) return 0;

  const deliveredCount = deliveries.filter(
    (delivery) =>
      delivery.status === 'Out for Delivery' || delivery.status === 'Confirmed',
  ).length;

  return Math.round((deliveredCount / deliveries.length) * 100);
}
