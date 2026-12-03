import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeQrFromImageData } from '../../src/utils/qr-image';

const mockJsQR = vi.fn();

vi.mock('jsqr', () => ({
  default: (...args: unknown[]) => mockJsQR(...args),
}));

describe('decodeQrFromImageData', () => {
  beforeEach(() => {
    mockJsQR.mockReset();
  });

  it('returns null when no QR code is found', () => {
    mockJsQR.mockReturnValue(null);

    const data = new Uint8ClampedArray(16);
    const result = decodeQrFromImageData(data, 4, 4);

    expect(result).toBeNull();
    expect(mockJsQR).toHaveBeenCalledWith(data, 4, 4);
  });

  it('returns the decoded QR data when a code is found', () => {
    mockJsQR.mockReturnValue({ data: 'PKG-42' });

    const data = new Uint8ClampedArray(16);
    const result = decodeQrFromImageData(data, 4, 4);

    expect(result).toBe('PKG-42');
    expect(mockJsQR).toHaveBeenCalledWith(data, 4, 4);
  });
});
