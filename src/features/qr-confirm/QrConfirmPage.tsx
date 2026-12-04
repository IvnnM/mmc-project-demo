import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { advanceDelivery, getDeliveryById } from '../../data/queries/deliveries';
import { getPackageById } from '../../data/queries/packages';
import { getProjectById } from '../../data/queries/projects';
import type {
  Delivery,
  DeliveryStatus,
  Package,
  Project,
} from '../../types/entities';
import { formatDate, formatDateTime } from '../../utils/format';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const NEXT_STEP: Record<
  Exclude<DeliveryStatus, 'Confirmed'>,
  { next: DeliveryStatus; title: string; description: string; action: string }
> = {
  Pending: {
    next: 'At Warehouse',
    title: 'Receive at Warehouse',
    description: 'Confirm the package has arrived at the warehouse.',
    action: 'Mark as At Warehouse',
  },
  'At Warehouse': {
    next: 'Out for Delivery',
    title: 'Dispatch for Delivery',
    description: 'Confirm the package is leaving the warehouse for delivery.',
    action: 'Mark as Out for Delivery',
  },
  'Out for Delivery': {
    next: 'Confirmed',
    title: 'Confirm Delivery',
    description: 'Attach a photo showing the delivered package, then confirm.',
    action: 'Confirm Delivery',
  },
};

const STEP_NUMBER: Record<DeliveryStatus, number> = {
  Pending: 1,
  'At Warehouse': 2,
  'Out for Delivery': 3,
  Confirmed: 3,
};

export default function QrConfirmPage() {
  const [searchParams] = useSearchParams();
  const deliveryId = Number(searchParams.get('deliveryId'));
  const token = searchParams.get('token') ?? '';

  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [project, setProject] = useState<Project | undefined>();
  const [packages, setPackages] = useState<Package[]>([]);
  const [photo, setPhoto] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setPhoto('');
    setFileName('');
    setError('');

    if (!Number.isInteger(deliveryId) || deliveryId <= 0 || !token) {
      setDelivery(null);
      setProject(undefined);
      setPackages([]);
      return;
    }

    const foundDelivery = getDeliveryById(deliveryId);
    if (!foundDelivery || foundDelivery.confirmationToken !== token) {
      setDelivery(null);
      setProject(undefined);
      setPackages([]);
      return;
    }

    setDelivery(foundDelivery);
    setProject(getProjectById(foundDelivery.projectId));
    setPackages(
      (foundDelivery.packageIds ?? [])
        .map((packageId) => getPackageById(packageId))
        .filter((packageRecord): packageRecord is Package => Boolean(packageRecord)),
    );
  }, [deliveryId, token]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file for the confirmation photo.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('The confirmation photo must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
        setFileName(file.name);
      } else {
        setError('Unable to read the selected image.');
      }
    };
    reader.onerror = () => setError('Unable to read the selected image.');
    reader.readAsDataURL(file);
  };

  const step =
    delivery && delivery.status !== 'Confirmed' ? NEXT_STEP[delivery.status] : undefined;
  const requiresPhoto = step?.next === 'Confirmed';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!delivery || !step) return;
    if (requiresPhoto && !photo) {
      setError('Attach a photo of the delivered package before confirming.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = advanceDelivery(
        delivery.id,
        token,
        requiresPhoto ? photo : undefined,
      );
      setDelivery(updated);
      setProject(getProjectById(updated.projectId));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Unable to update the delivery. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!delivery) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
        <div className="card border-0 shadow-sm text-center" style={{ maxWidth: '520px' }}>
          <div className="card-body p-5">
            <i className="bi bi-shield-exclamation display-5 text-danger" />
            <h1 className="h4 mt-3">Invalid or missing confirmation link</h1>
            <p className="text-muted mb-0">
              This delivery confirmation link is missing, expired, or does not match a
              delivery in this browser. Ask the project team for a new QR code.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isConfirmed = delivery.status === 'Confirmed';

  return (
    <div className="min-vh-100 bg-light py-4 py-md-5">
      <div className="container" style={{ maxWidth: '760px' }}>
        <div className="text-center mb-4">
          <div className="display-6 text-primary mb-1">
            <i className="bi bi-box-seam" />
          </div>
          <h1 className="h4 mb-1">Delivery Tracking</h1>
          <p className="text-muted mb-0">PhilGEPS Procurement Tracker</p>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-body p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
              <div>
                <div className="small text-muted">Delivery No.</div>
                <div className="h5 mb-0">{delivery.deliveryNo}</div>
              </div>
              <StatusBadge status={delivery.status} />
            </div>

            <dl className="row mb-4">
              <dt className="col-sm-4 text-muted fw-normal">Project</dt>
              <dd className="col-sm-8">
                {project ? `${project.refNo} · ${project.name}` : 'Unknown project'}
              </dd>
              <dt className="col-sm-4 text-muted fw-normal">Agency</dt>
              <dd className="col-sm-8">{project?.agency ?? '—'}</dd>
              <dt className="col-sm-4 text-muted fw-normal">Expected Date</dt>
              <dd className="col-sm-8">{formatDate(delivery.expectedDate)}</dd>
              <dt className="col-sm-4 text-muted fw-normal">Packages</dt>
              <dd className="col-sm-8 mb-0">
                {packages.length === 0
                  ? 'No packages found'
                  : packages
                      .map(
                        (packageRecord) =>
                          `#${packageRecord.num} × ${delivery.packageQuantities?.[packageRecord.id] ?? 1} (${packageRecord.width} × ${packageRecord.height} × ${packageRecord.length})`,
                      )
                      .join(', ')}
              </dd>
            </dl>

            {isConfirmed ? (
              <div className="alert alert-success">
                <div className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill mt-1" />
                  <div>
                    <div className="fw-semibold">Delivery confirmed</div>
                    <div className="small">
                      Confirmed {formatDateTime(delivery.confirmedAt)}. This link has already
                      been used.
                    </div>
                  </div>
                </div>
                {delivery.confirmationPhoto ? (
                  <img
                    src={delivery.confirmationPhoto}
                    alt="Delivery confirmation"
                    className="img-fluid rounded border mt-3"
                  />
                ) : null}
              </div>
            ) : step ? (
              <>
                <h2 className="h6">
                  Step {STEP_NUMBER[delivery.status]} of 3 · {step.title}
                </h2>
                <p className="text-muted small">{step.description}</p>

                {error ? <div className="alert alert-danger py-2 small">{error}</div> : null}

                <form onSubmit={handleSubmit}>
                  {requiresPhoto ? (
                    <div className="mb-3">
                      <label className="form-label" htmlFor="confirmation-photo">
                        Confirmation Photo
                      </label>
                      <input
                        id="confirmation-photo"
                        className="form-control"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        required
                        data-testid="confirmation-photo"
                      />
                      <div className="form-text">
                        Image files up to 2 MB. {fileName ? `Selected: ${fileName}` : ''}
                      </div>
                    </div>
                  ) : null}

                  {photo ? (
                    <img
                      src={photo}
                      alt="Selected confirmation preview"
                      className="img-fluid rounded border mb-3"
                    />
                  ) : null}

                  <button
                    className="btn btn-success w-100"
                    type="submit"
                    disabled={submitting || (requiresPhoto && !photo)}
                    data-testid="submit-confirmation"
                  >
                    {submitting ? 'Saving…' : step.action}
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>

        <p className="text-center text-muted small mt-4 mb-0">
          This confirmation page does not require a login. The delivery token is your access
          key, so only share it with the intended recipient.
        </p>
      </div>
    </div>
  );
}
