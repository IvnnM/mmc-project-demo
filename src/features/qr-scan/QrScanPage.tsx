import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Link } from 'react-router-dom';
import {
  addPackageStockTransactions,
  getStockOnHand,
} from '../../data/queries/stockTransactions';
import { getItems } from '../../data/queries/items';
import { getPackageById, getPackagesByNumber } from '../../data/queries/packages';
import { getProjectById } from '../../data/queries/projects';
import type { Item, Package, StockType } from '../../types/entities';
import { formatCurrency } from '../../utils/format';
import { parsePackageQrValue } from '../../utils/qr';
import { decodeQrFromImageData } from '../../utils/qr-image';

const SCANNER_ID = 'package-qr-reader';

export default function QrScanPage() {
  const [manualCode, setManualCode] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [packageRecord, setPackageRecord] = useState<Package | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [transactionType, setTransactionType] = useState<StockType>('IN');
  const [packageCount, setPackageCount] = useState('');
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setScannerActive(false);
    if (!scanner) return;

    try {
      await scanner.stop();
    } catch {
      // The scanner may already have been stopped by the success callback.
    }
    try {
      scanner.clear();
    } catch {
      // Ignore DOM cleanup errors from a partially started scanner.
    }
  }, []);

  const showPackage = useCallback((foundPackage: Package) => {
    setError('');
    setMessage('');
    setPackageRecord(foundPackage);
    setItems(getItems({ packageId: foundPackage.id }));
    setTransactionType('IN');
    setPackageCount('');
    setReference('');
  }, []);

  const clearLoadedPackage = useCallback(() => {
    setPackageRecord(null);
    setItems([]);
  }, []);

  const loadPackageByQrValue = useCallback(
    (rawValue: string): boolean => {
      setError('');
      setMessage('');

      const packageId = parsePackageQrValue(rawValue);
      if (!packageId) {
        clearLoadedPackage();
        setError('That code is not a recognized package QR code.');
        return false;
      }

      const foundPackage = getPackageById(packageId);
      if (!foundPackage) {
        clearLoadedPackage();
        setError(`Package QR ${rawValue.trim()} was not found in this browser.`);
        return false;
      }

      showPackage(foundPackage);
      return true;
    },
    [clearLoadedPackage, showPackage],
  );

  const loadPackageByNumber = useCallback(
    (rawValue: string): boolean => {
      setError('');
      setMessage('');

      const normalized = rawValue.trim().replace(/^#/, '');
      if (!/^\d+$/.test(normalized)) {
        clearLoadedPackage();
        setError('Enter the Package # shown in the package details (for example 201).');
        return false;
      }

      const packageNumber = Number(normalized);
      if (!Number.isInteger(packageNumber) || packageNumber <= 0) {
        clearLoadedPackage();
        setError('Enter a valid Package # greater than zero.');
        return false;
      }

      const matches = getPackagesByNumber(packageNumber);
      if (matches.length === 0) {
        clearLoadedPackage();
        setError(`Package #${packageNumber} was not found in this browser.`);
        return false;
      }

      if (matches.length > 1) {
        clearLoadedPackage();
        const projectRefs = matches
          .map((packageRecord) => getProjectById(packageRecord.projectId)?.refNo)
          .filter((refNo): refNo is string => Boolean(refNo))
          .join(', ');
        setError(
          `Package #${packageNumber} is used in more than one project${
            projectRefs ? ` (${projectRefs})` : ''
          }. Scan the package QR code to choose the correct one.`,
        );
        return false;
      }

      const foundPackage = matches[0];
      if (!foundPackage) {
        clearLoadedPackage();
        setError(`Package #${packageNumber} was not found in this browser.`);
        return false;
      }

      showPackage(foundPackage);
      return true;
    },
    [clearLoadedPackage, showPackage],
  );

  const startScanner = async () => {
    setCameraError('');
    setError('');
    setMessage('');

    if (scannerRef.current) {
      await stopScanner();
    }

    const scanner = new Html5Qrcode(SCANNER_ID);
    scannerRef.current = scanner;
    setScannerActive(true);

    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          void stopScanner().then(() => loadPackageByQrValue(decodedText));
        },
        () => {
          // Decode errors are expected while no QR code is in view.
        },
      );
    } catch (reason) {
      scannerRef.current = null;
      setScannerActive(false);
      try {
        scanner.clear();
      } catch {
        // Ignore cleanup failure for a scanner that never started.
      }
      setCameraError(
        reason instanceof Error
          ? `Camera unavailable: ${reason.message}`
          : 'Camera unavailable. Use manual package entry below.',
      );
    }
  };

  const handleImageUpload = async (file: File) => {
    setError('');
    setMessage('');

    const image = new Image();
    const url = URL.createObjectURL(file);

    try {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('Failed to load image.'));
        image.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      if (!context) {
        setError('Unable to read the uploaded image.');
        return;
      }
      context.drawImage(image, 0, 0);
      const imageData = context.getImageData(0, 0, image.width, image.height);
      const code = decodeQrFromImageData(imageData.data, imageData.width, imageData.height);

      URL.revokeObjectURL(url);

      if (!code) {
        setError('No QR code found in the uploaded image.');
        return;
      }

      loadPackageByQrValue(code);
    } catch (reason) {
      URL.revokeObjectURL(url);
      setError(
        reason instanceof Error ? reason.message : 'Unable to read the uploaded image.',
      );
    }
  };

  useEffect(
    () => () => {
      const scanner = scannerRef.current;
      if (scanner) {
        scanner
          .stop()
          .catch(() => undefined)
          .finally(() => {
            try {
              scanner.clear();
            } catch {
              // Ignore cleanup failure during unmount.
            }
          });
      }
    },
    [],
  );

  const handleManualSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loadPackageByNumber(manualCode)) {
      setManualCode('');
    }
  };

  const handleReset = () => {
    void stopScanner();
    setManualCode('');
    setPackageRecord(null);
    setItems([]);
    setTransactionType('IN');
    setPackageCount('');
    setReference('');
    setMessage('');
    setError('');
    setCameraError('');
  };

  const handleTransactionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!packageRecord) {
      setError('Load a package before recording a stock transaction.');
      return;
    }

    const packageCountValue = Number(packageCount);
    if (!Number.isInteger(packageCountValue) || packageCountValue <= 0) {
      setError('Number of packages must be a positive whole number.');
      return;
    }

    try {
      const transactions = addPackageStockTransactions({
        projectId: packageRecord.projectId,
        packageId: packageRecord.id,
        packageCount: packageCountValue,
        type: transactionType,
        reference,
      });
      setItems(getItems({ packageId: packageRecord.id }));
      const packageLabel = packageCountValue === 1 ? 'package' : 'packages';
      const itemLabel = transactions.length === 1 ? 'item' : 'items';
      setMessage(
        `${transactionType === 'IN' ? 'Stock in' : 'Stock out'} recorded for ${
          packageCountValue
        } ${packageLabel} (${transactions.length} ${itemLabel}).`,
      );
      setPackageCount('');
      setReference('');
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Unable to record the stock transaction.',
      );
    }
  };

  const parsedPackageCount = Number(packageCount);
  const hasValidPackageCount =
    Number.isInteger(parsedPackageCount) && parsedPackageCount > 0;

  const project = packageRecord ? getProjectById(packageRecord.projectId) : undefined;

  return (
    <div className="container-xxl">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Scan Package QR</h1>
          <p className="text-muted mb-0">
            Scan a package QR label or enter the Package # shown in the package details.
          </p>
        </div>
        <button className="btn btn-outline-secondary" type="button" onClick={handleReset}>
          <i className="bi bi-arrow-counterclockwise me-1" /> Reset
        </button>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white">
              <h2 className="h6 mb-0">Camera Scanner</h2>
            </div>
            <div className="card-body">
              <div className="position-relative mb-3">
                <div id={SCANNER_ID} className="qr-scanner-region" />
                {!scannerActive ? (
                  <div className="qr-scanner-placeholder">
                    <i className="bi bi-camera display-6" />
                    <p className="small mb-0">Camera preview appears here</p>
                  </div>
                ) : null}
              </div>

              {cameraError ? (
                <div className="alert alert-warning py-2 small">{cameraError}</div>
              ) : null}

              <div className="d-flex gap-2 mb-3">
                <button
                  className="btn btn-primary flex-grow-1"
                  type="button"
                  onClick={() => void startScanner()}
                  disabled={scannerActive}
                  data-testid="scanner-start"
                >
                  <i className="bi bi-camera-video me-1" /> Start Camera
                </button>
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => void stopScanner()}
                  disabled={!scannerActive}
                >
                  Stop
                </button>
              </div>

              <div className="d-flex gap-2 mb-3">
                <button
                  className="btn btn-outline-primary flex-grow-1"
                  type="button"
                  onClick={() => void imageInputRef.current?.click()}
                  data-testid="upload-qr-image"
                >
                  <i className="bi bi-cloud-arrow-up me-1" /> Upload QR Image
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  data-testid="upload-qr-file"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleImageUpload(file);
                  }}
                />
              </div>

              <hr />

              <h3 className="h6">Manual Package Number</h3>
              <p className="small text-muted">
                Enter the Package # shown in the package details (for example{' '}
                <code>201</code>).
              </p>
              <form className="d-flex gap-2" onSubmit={handleManualSubmit}>
                <input
                  className="form-control"
                  aria-label="Package number"
                  placeholder="e.g. 201"
                  value={manualCode}
                  onChange={(event) => setManualCode(event.target.value)}
                  required
                  data-testid="manual-package-input"
                />
                <button
                  className="btn btn-outline-primary text-nowrap"
                  type="submit"
                  data-testid="load-package"
                >
                  Load Package
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          {packageRecord ? (
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h2 className="h6 mb-0">Package #{packageRecord.num}</h2>
                <span className="badge text-bg-light">QR: {packageRecord.qrCode}</span>
              </div>
              <div className="card-body">
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <div className="small text-muted">Project</div>
                    <div>{project ? `${project.refNo} · ${project.name}` : 'Unknown project'}</div>
                  </div>
                  <div className="col-6">
                    <div className="small text-muted">Dimensions</div>
                    <div>
                      {packageRecord.width} × {packageRecord.height} ×{' '}
                      {packageRecord.length}
                    </div>
                  </div>
                </div>

                {items.length === 0 ? (
                  <div className="alert alert-info py-2 small">
                    This package has no items yet. Add items on the project packages page first.
                    {project ? (
                      <>
                        {' '}
                        <Link to={`/projects/${project.id}/packages`}>Open packages</Link>
                      </>
                    ) : null}
                  </div>
                ) : (
                  <div className="table-responsive mb-3">
                    <table className="table table-sm align-middle">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th className="text-end">Qty / Package</th>
                          <th className="text-end">On Hand</th>
                          <th className="text-end">Unit Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <div className="fw-semibold">{item.name}</div>
                              <div className="small text-muted">{item.unit}</div>
                            </td>
                            <td className="text-end">{item.quantity}</td>
                            <td className="text-end" data-testid={`item-on-hand-${item.id}`}>
                              {getStockOnHand(item.id)}
                            </td>
                            <td className="text-end">{formatCurrency(item.unitCost)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {message ? <div className="alert alert-success py-2 small">{message}</div> : null}
                {error ? <div className="alert alert-danger py-2 small">{error}</div> : null}

                {items.length > 0 ? (
                  <form onSubmit={handleTransactionSubmit}>
                    <h3 className="h6">Record Package Stock Transaction</h3>
                    <p className="small text-muted">
                      Every item will move by its package quantity × the number of packages.
                    </p>
                    <div className="row g-2">
                      <div className="col-6">
                        <label className="form-label small" htmlFor="stock-type">
                          Type
                        </label>
                        <select
                          id="stock-type"
                          className="form-select form-select-sm"
                          value={transactionType}
                          onChange={(event) =>
                            setTransactionType(event.target.value as StockType)
                          }
                          data-testid="stock-type"
                        >
                          <option value="IN">Stock In</option>
                          <option value="OUT">Stock Out</option>
                        </select>
                      </div>
                      <div className="col-6">
                        <label className="form-label small" htmlFor="stock-package-count">
                          Number of Packages
                        </label>
                        <input
                          id="stock-package-count"
                          className="form-control form-control-sm"
                          type="number"
                          min="1"
                          step="1"
                          value={packageCount}
                          onChange={(event) => setPackageCount(event.target.value)}
                          required
                          data-testid="stock-package-count"
                        />
                      </div>
                      <div className="col-12">
                        <div className="border rounded bg-light p-2 small">
                          <div className="text-muted mb-1">Movement preview</div>
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="d-flex justify-content-between gap-2"
                            >
                              <span>{item.name}</span>
                              <span>
                                {item.quantity} {item.unit} / package
                                {hasValidPackageCount
                                  ? ` × ${parsedPackageCount} = ${
                                      item.quantity * parsedPackageCount
                                    } ${item.unit}`
                                  : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="col-12">
                        <label className="form-label small" htmlFor="stock-reference">
                          Reference
                        </label>
                        <input
                          id="stock-reference"
                          className="form-control form-control-sm"
                          placeholder="Delivery receipt, adjustment, etc."
                          value={reference}
                          onChange={(event) => setReference(event.target.value)}
                          data-testid="stock-reference"
                        />
                      </div>
                      <div className="col-12">
                        <button
                          className="btn btn-primary btn-sm w-100"
                          type="submit"
                          data-testid="record-stock"
                        >
                          Record {transactionType === 'IN' ? 'Stock In' : 'Stock Out'}
                        </button>
                      </div>
                    </div>
                  </form>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex flex-column align-items-center justify-content-center text-center py-5">
                <i className="bi bi-qr-code-scan display-6 text-muted" />
                <h2 className="h6 mt-3">No package loaded</h2>
                <p className="text-muted small mb-0">
                  Start the camera or enter a Package # to load its items and record stock.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
