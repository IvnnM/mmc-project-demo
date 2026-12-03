import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Link } from 'react-router-dom';
import { addStockTransaction } from '../../data/queries/stockTransactions';
import { getItems } from '../../data/queries/items';
import { getPackageById } from '../../data/queries/packages';
import { getProjectById } from '../../data/queries/projects';
import type { Item, Package, StockType } from '../../types/entities';
import { formatCurrency } from '../../utils/format';
import { parsePackageQrValue } from '../../utils/qr';

const SCANNER_ID = 'package-qr-reader';

export default function QrScanPage() {
  const [manualCode, setManualCode] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [packageRecord, setPackageRecord] = useState<Package | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [transactionType, setTransactionType] = useState<StockType>('IN');
  const [quantity, setQuantity] = useState('');
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);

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

  const loadPackage = useCallback((rawValue: string) => {
    setError('');
    setMessage('');

    const packageId = parsePackageQrValue(rawValue);
    if (!packageId) {
      setPackageRecord(null);
      setItems([]);
      setError('That code is not a recognized PhilGEPS package QR code.');
      return;
    }

    const foundPackage = getPackageById(packageId);
    if (!foundPackage) {
      setPackageRecord(null);
      setItems([]);
      setError(`Package ${packageId} was not found in this browser.`);
      return;
    }

    setPackageRecord(foundPackage);
    setItems(getItems({ packageId: foundPackage.id }));
    setSelectedItemId('');
    setTransactionType('IN');
    setQuantity('');
    setReference('');
  }, []);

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
          void stopScanner().then(() => loadPackage(decodedText));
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
    loadPackage(manualCode);
    setManualCode('');
  };

  const handleReset = () => {
    void stopScanner();
    setPackageRecord(null);
    setItems([]);
    setSelectedItemId('');
    setQuantity('');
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

    const itemId = Number(selectedItemId);
    const selectedItem = items.find((item) => item.id === itemId);
    if (!selectedItem) {
      setError('Select an item for this transaction.');
      return;
    }

    const quantityValue = Number(quantity);
    if (!Number.isFinite(quantityValue) || quantityValue <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    if (transactionType === 'OUT' && selectedItem.quantity < quantityValue) {
      setError(
        `Insufficient stock. Only ${selectedItem.quantity} ${selectedItem.unit} available.`,
      );
      return;
    }

    try {
      addStockTransaction({
        projectId: packageRecord.projectId,
        packageId: packageRecord.id,
        itemId,
        type: transactionType,
        quantity: quantityValue,
        reference,
      });
      setItems(getItems({ packageId: packageRecord.id }));
      setMessage(
        `${transactionType === 'IN' ? 'Stock in' : 'Stock out'} recorded for ${
          selectedItem.name
        }.`,
      );
      setQuantity('');
      setReference('');
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Unable to record the stock transaction.',
      );
    }
  };

  const project = packageRecord ? getProjectById(packageRecord.projectId) : undefined;

  return (
    <div className="container-xxl">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Scan Package QR</h1>
          <p className="text-muted mb-0">
            Scan a package label or enter its code manually to record stock in and stock out.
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

              <div className="d-flex gap-2">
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

              <hr />

              <h3 className="h6">Manual Package Entry</h3>
              <p className="small text-muted">
                Use the package QR text (for example <code>PKG-1</code>) or just the package ID.
              </p>
              <form className="d-flex gap-2" onSubmit={handleManualSubmit}>
                <input
                  className="form-control"
                  aria-label="Package QR code"
                  placeholder="PKG-1 or 1"
                  value={manualCode}
                  onChange={(event) => setManualCode(event.target.value)}
                  required
                  data-testid="manual-qr-input"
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
                <span className="badge text-bg-light">{packageRecord.qrCode}</span>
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
                    <h3 className="h6">Record Stock Transaction</h3>
                    <div className="row g-2">
                      <div className="col-12">
                        <label className="form-label small" htmlFor="stock-item">
                          Item
                        </label>
                        <select
                          id="stock-item"
                          className="form-select form-select-sm"
                          value={selectedItemId}
                          onChange={(event) => setSelectedItemId(event.target.value)}
                          required
                          data-testid="stock-item"
                        >
                          <option value="">Select an item</option>
                          {items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} — {item.quantity} {item.unit} on hand
                            </option>
                          ))}
                        </select>
                      </div>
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
                        <label className="form-label small" htmlFor="stock-quantity">
                          Quantity
                        </label>
                        <input
                          id="stock-quantity"
                          className="form-control form-control-sm"
                          type="number"
                          min="1"
                          step="1"
                          value={quantity}
                          onChange={(event) => setQuantity(event.target.value)}
                          required
                          data-testid="stock-quantity"
                        />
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
                  Start the camera or enter a package code to load its items and record stock.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
