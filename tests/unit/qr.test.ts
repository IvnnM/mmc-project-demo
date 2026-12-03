import { describe, expect, it } from 'vitest';
import {
  buildConfirmationUrl,
  buildPackageQrValue,
  generateConfirmationToken,
  parseConfirmationUrl,
  parsePackageQrValue,
} from '../../src/utils/qr';

describe('QR utilities', () => {
  it('builds and parses package QR values', () => {
    expect(buildPackageQrValue(12)).toBe('PKG-12');
    expect(parsePackageQrValue('PKG-12')).toBe(12);
    expect(parsePackageQrValue('pkg-12')).toBe(12);
    expect(parsePackageQrValue('12')).toBe(12);
    expect(parsePackageQrValue('  12  ')).toBe(12);
  });

  it('rejects invalid package QR values', () => {
    expect(parsePackageQrValue('')).toBeNull();
    expect(parsePackageQrValue('PKG-0')).toBeNull();
    expect(parsePackageQrValue('package-1')).toBeNull();
    expect(parsePackageQrValue('PKG-abc')).toBeNull();
  });

  it('generates URL-safe 128-bit confirmation tokens', () => {
    const token = generateConfirmationToken();

    expect(token).toHaveLength(22);
    expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(generateConfirmationToken()).not.toBe(token);
  });

  it('builds and parses the hash-router confirmation URL', () => {
    const url = buildConfirmationUrl(7, 'token_value');

    expect(url).toBe('http://localhost/#/confirm?deliveryId=7&token=token_value');
    expect(parseConfirmationUrl(url)).toEqual({ deliveryId: 7, token: 'token_value' });
  });

  it('rejects malformed confirmation URLs', () => {
    expect(parseConfirmationUrl('not a URL')).toBeNull();
    expect(
      parseConfirmationUrl('http://localhost/#/confirm?deliveryId=x&token=y'),
    ).toBeNull();
    expect(
      parseConfirmationUrl('http://localhost/#/confirm?deliveryId=1'),
    ).toBeNull();
  });
});
