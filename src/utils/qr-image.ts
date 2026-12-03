import jsQR from 'jsqr';

export function decodeQrFromImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string | null {
  const code = jsQR(data, width, height);
  return code ? code.data : null;
}