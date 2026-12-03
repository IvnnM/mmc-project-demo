export const PACKAGE_QR_PREFIX = 'PKG-';

export function buildPackageQrValue(packageId: number): string {
  return `${PACKAGE_QR_PREFIX}${packageId}`;
}

export function parsePackageQrValue(rawValue: string): number | null {
  const value = rawValue.trim();
  const match = /^PKG-(\d+)$/i.exec(value) ?? /^(\d+)$/.exec(value);
  const idPart = match?.[1];
  if (!idPart) return null;

  const packageId = Number(idPart);
  return Number.isInteger(packageId) && packageId > 0 ? packageId : null;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function generateConfirmationToken(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function buildConfirmationUrl(deliveryId: number, token: string): string {
  const base =
    typeof window !== 'undefined' ? window.location.href.split('#')[0] : 'http://localhost/';
  return `${base}#/confirm?deliveryId=${deliveryId}&token=${encodeURIComponent(token)}`;
}

export function parseConfirmationUrl(
  value: string,
): { deliveryId: number; token: string } | null {
  try {
    const url = new URL(value);
    const hash = url.hash.replace(/^#/, '');
    const queryIndex = hash.indexOf('?');
    const query = new URLSearchParams(
      queryIndex >= 0 ? hash.slice(queryIndex + 1) : url.search,
    );
    const deliveryId = Number(query.get('deliveryId'));
    const token = query.get('token');

    if (!Number.isInteger(deliveryId) || deliveryId <= 0 || !token) {
      return null;
    }

    return { deliveryId, token };
  } catch {
    return null;
  }
}
