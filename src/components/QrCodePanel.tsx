import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodePanelProps {
  value: string;
  title?: string;
  downloadName?: string;
  size?: number;
}

export function QrCodePanel({
  value,
  title = 'QR code',
  downloadName = 'qr-code.png',
  size = 220,
}: QrCodePanelProps) {
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setDataUrl('');
    setError('');

    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Unable to generate QR code.');
        }
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div className="text-center">
      {title ? <h6 className="mb-3">{title}</h6> : null}
      {error ? <div className="alert alert-danger py-2 small">{error}</div> : null}
      {!dataUrl && !error ? (
        <div className="text-muted small py-5">Generating QR code…</div>
      ) : null}
      {dataUrl ? (
        <>
          <img
            src={dataUrl}
            alt={title}
            width={size}
            height={size}
            className="img-fluid border rounded bg-white p-2"
          />
          <div className="mt-3">
            <a className="btn btn-sm btn-outline-secondary" href={dataUrl} download={downloadName}>
              Download QR
            </a>
          </div>
        </>
      ) : null}
    </div>
  );
}
