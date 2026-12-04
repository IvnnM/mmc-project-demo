const CURRENCY_FORMATTER = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number): string {
  return CURRENCY_FORMATTER.format(Number.isFinite(value) ? value : 0);
}

export function formatDate(value?: string): string {
  if (!value) return '—';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(value?: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Ongoing':
    case 'In Transit':
    case 'At Warehouse':
      return 'text-bg-info';
    case 'Delivered':
    case 'Out for Delivery':
      return 'text-bg-primary';
    case 'Confirmed':
    case 'Completed':
      return 'text-bg-success';
    case 'Cancelled':
      return 'text-bg-danger';
    case 'Pending':
    default:
      return 'text-bg-secondary';
  }
}
