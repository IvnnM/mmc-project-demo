import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { Modal } from '../../components/Modal';
import { QrCodePanel } from '../../components/QrCodePanel';
import { StatusBadge } from '../../components/StatusBadge';
import {
  addDelivery,
  deleteDelivery,
  getDeliveries,
  updateDeliveryStatus,
} from '../../data/queries/deliveries';
import { getPackageById, getPackages } from '../../data/queries/packages';
import { getProjectById, getProjects } from '../../data/queries/projects';
import { useDraftForm } from '../../hooks/useDraftForm';
import type {
  Delivery,
  DeliveryStatus,
  Package,
  Project,
} from '../../types/entities';
import { draftKeys } from '../../utils/drafts';
import { formatDate } from '../../utils/format';

const DELIVERY_STATUSES: DeliveryStatus[] = [
  'Pending',
  'At Warehouse',
  'Out for Delivery',
  'Confirmed',
];

interface DeliveryFormState {
  projectId: string;
  deliveryNo: string;
  expectedDate: string;
  status: DeliveryStatus;
  packageIds: number[];
  packageQuantities: Record<number, number>;
}

const EMPTY_FORM: DeliveryFormState = {
  projectId: '',
  deliveryNo: '',
  expectedDate: '',
  status: 'Pending',
  packageIds: [],
  packageQuantities: {},
};

export default function DeliveriesPage() {
  const { canWrite } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [filterProject, setFilterProject] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const {
    form,
    update: updateForm,
    load: loadForm,
    clear: clearForm,
    draftRestored,
  } = useDraftForm<DeliveryFormState>({ ...EMPTY_FORM });
  const [formPackages, setFormPackages] = useState<Package[]>([]);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [copied, setCopied] = useState(false);

  const refreshDeliveries = useCallback(() => {
    setDeliveries(
      getDeliveries({
        projectId: filterProject ? Number(filterProject) : undefined,
      }),
    );
  }, [filterProject]);

  useEffect(() => {
    setProjects(getProjects());
    refreshDeliveries();
  }, [refreshDeliveries]);

  useEffect(() => {
    if (!form.projectId) {
      setFormPackages([]);
      return;
    }
    setFormPackages(getPackages({ projectId: Number(form.projectId) }));
  }, [form.projectId]);

  const projectName = (projectId: number) =>
    projects.find((project) => project.id === projectId)?.name ?? 'Unknown project';

  const openAdd = () => {
    const fallback: DeliveryFormState = {
      ...EMPTY_FORM,
      expectedDate: new Date().toISOString().slice(0, 10),
    };
    const draft = loadForm(draftKeys.deliveryAdd, fallback);
    const draftProjectId = Number(draft.projectId);
    const project =
      Number.isInteger(draftProjectId) && draftProjectId > 0
        ? getProjectById(draftProjectId)
        : undefined;
    const packages = project ? getPackages({ projectId: project.id }) : [];
    const availablePackageIds = new Set(packages.map((packageRecord) => packageRecord.id));
    const draftPackageIds = Array.isArray(draft.packageIds) ? draft.packageIds : [];
    const draftQuantities = draft.packageQuantities ?? {};
    const packageIds = draftPackageIds.filter((id) => availablePackageIds.has(id));
    const packageQuantities: Record<number, number> = {};
    for (const packageId of packageIds) {
      const quantity = Number(draftQuantities[packageId]);
      packageQuantities[packageId] =
        Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
    }
    const normalizedDraft = project
      ? {
          ...fallback,
          ...draft,
          packageIds,
          packageQuantities,
        }
      : { ...fallback };

    updateForm(normalizedDraft);
    setFormPackages(packages);
    setFormError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setFormError('');
    setShowModal(false);
  };

  const discardDraft = () => {
    clearForm({ ...EMPTY_FORM });
    setFormError('');
    setShowModal(false);
  };

  const handleProjectChange = (projectIdValue: string) => {
    const projectId = Number(projectIdValue);
    const packages = projectIdValue ? getPackages({ projectId }) : [];
    const suggestedDeliveryNo = projectIdValue
      ? `DEL-${String(projectId).padStart(2, '0')}-${String(
          getDeliveries({ projectId }).length + 1,
        ).padStart(3, '0')}`
      : '';

    updateForm((previous) => ({
      ...previous,
      projectId: projectIdValue,
      deliveryNo: suggestedDeliveryNo,
      packageIds: [],
      packageQuantities: {},
    }));
    setFormPackages(packages);
  };

  const togglePackage = (packageId: number) => {
    updateForm((previous) => {
      if (previous.packageIds.includes(packageId)) {
        const packageQuantities = { ...previous.packageQuantities };
        delete packageQuantities[packageId];
        return {
          ...previous,
          packageIds: previous.packageIds.filter((id) => id !== packageId),
          packageQuantities,
        };
      }

      return {
        ...previous,
        packageIds: [...previous.packageIds, packageId],
        packageQuantities: { ...previous.packageQuantities, [packageId]: 1 },
      };
    });
  };

  const updatePackageQuantity = (packageId: number, value: string) => {
    const quantity = Number(value);
    updateForm((previous) => ({
      ...previous,
      packageQuantities: {
        ...previous.packageQuantities,
        [packageId]:
          Number.isInteger(quantity) && quantity > 0 ? quantity : 1,
      },
    }));
  };

  const packageTotal = (delivery: Delivery) =>
    delivery.packageIds.reduce(
      (total, packageId) =>
        total + (delivery.packageQuantities?.[packageId] ?? 1),
      0,
    );

  const packageSummary = (delivery: Delivery) =>
    delivery.packageIds
      .map((packageId) => {
        const packageRecord = getPackageById(packageId);
        return `#${packageRecord?.num ?? packageId} × ${
          delivery.packageQuantities?.[packageId] ?? 1
        }`;
      })
      .join(', ');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');

    const projectId = Number(form.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      setFormError('Select a project.');
      return;
    }
    if (!form.expectedDate) {
      setFormError('Expected date is required.');
      return;
    }
    if (form.packageIds.length === 0) {
      setFormError('Select at least one package for this delivery.');
      return;
    }

    const packageQuantities: Record<number, number> = {};
    for (const packageId of form.packageIds) {
      const quantity = form.packageQuantities[packageId] ?? 1;
      if (!Number.isInteger(quantity) || quantity <= 0) {
        setFormError('Each selected package must have a quantity of at least 1.');
        return;
      }
      packageQuantities[packageId] = quantity;
    }

    try {
      addDelivery({
        projectId,
        deliveryNo: form.deliveryNo,
        expectedDate: form.expectedDate,
        status: form.status,
        packageIds: form.packageIds,
        packageQuantities,
      });
      clearForm({ ...EMPTY_FORM });
      setShowModal(false);
      setActionError('');
      refreshDeliveries();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to create the delivery.');
    }
  };

  const handleStatusChange = (deliveryId: number, status: DeliveryStatus) => {
    if (!canWrite) return;
    try {
      const updated = updateDeliveryStatus(deliveryId, status);
      if (updated && selectedDelivery?.id === deliveryId) {
        setSelectedDelivery(updated);
      }
      setActionError('');
      refreshDeliveries();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update the delivery status.',
      );
    }
  };

  const handleDelete = (delivery: Delivery) => {
    if (!canWrite) return;
    if (!window.confirm(`Delete delivery ${delivery.deliveryNo}?`)) return;

    try {
      deleteDelivery(delivery.id);
      if (selectedDelivery?.id === delivery.id) setSelectedDelivery(null);
      setActionError('');
      refreshDeliveries();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete the delivery.');
    }
  };

  const handleCopyLink = async () => {
    if (!selectedDelivery) return;
    if (!navigator.clipboard) {
      setActionError('Clipboard access is not available in this browser.');
      return;
    }

    try {
      await navigator.clipboard.writeText(selectedDelivery.qrCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError('Unable to copy the confirmation link.');
    }
  };

  return (
    <div className="container-xxl">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Deliveries</h1>
          <p className="text-muted mb-0">
            Create deliveries, track status, and print QR confirmation links.
          </p>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <select
            className="form-select form-select-sm"
            aria-label="Filter deliveries by project"
            value={filterProject}
            onChange={(event) => setFilterProject(event.target.value)}
          >
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.refNo} · {project.name}
              </option>
            ))}
          </select>
          {canWrite ? (
            <button
              className="btn btn-primary text-nowrap"
              type="button"
              onClick={openAdd}
              data-testid="add-delivery"
            >
              <i className="bi bi-plus-lg me-1" /> Add Delivery
            </button>
          ) : (
            <span className="badge text-bg-warning">Read-only mode</span>
          )}
        </div>
      </div>

      {actionError ? <div className="alert alert-danger py-2 small">{actionError}</div> : null}

      <div className="row g-4">
        <div className="col-12 col-xl-7">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white">
              <h2 className="h6 mb-0">Delivery Records ({deliveries.length})</h2>
            </div>
            <div className="card-body p-0">
              {deliveries.length === 0 ? (
                <div className="text-center py-5 px-3">
                  <i className="bi bi-truck display-6 text-muted" />
                  <p className="mt-3 mb-1 fw-semibold">No deliveries found</p>
                  <p className="text-muted mb-0">
                    {canWrite
                      ? 'Create a delivery and select the packages it contains.'
                      : 'No deliveries have been recorded for this filter.'}
                  </p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Delivery</th>
                        <th>Project</th>
                        <th>Expected</th>
                        <th className="text-end">Packages</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deliveries.map((delivery) => (
                        <tr key={delivery.id} data-testid={`delivery-row-${delivery.id}`}>
                          <td className="fw-semibold">{delivery.deliveryNo}</td>
                          <td>{projectName(delivery.projectId)}</td>
                          <td>{formatDate(delivery.expectedDate)}</td>
                          <td className="text-end">{packageTotal(delivery)}</td>
                          <td>
                            {canWrite ? (
                              <select
                                className="form-select form-select-sm"
                                aria-label={`Status for ${delivery.deliveryNo}`}
                                value={delivery.status}
                                onChange={(event) =>
                                  handleStatusChange(
                                    delivery.id,
                                    event.target.value as DeliveryStatus,
                                  )
                                }
                              >
                                {DELIVERY_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <StatusBadge status={delivery.status} />
                            )}
                          </td>
                          <td className="text-end text-nowrap">
                            <button
                              className="btn btn-sm btn-outline-primary me-1"
                              type="button"
                              onClick={() => setSelectedDelivery(delivery)}
                            >
                              QR
                            </button>
                            {canWrite ? (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                type="button"
                                onClick={() => handleDelete(delivery)}
                              >
                                Delete
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          {selectedDelivery ? (
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h2 className="h6 mb-0">{selectedDelivery.deliveryNo}</h2>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  type="button"
                  onClick={() => setSelectedDelivery(null)}
                >
                  Close
                </button>
              </div>
              <div className="card-body">
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <div className="small text-muted">Project</div>
                    <div>{projectName(selectedDelivery.projectId)}</div>
                  </div>
                  <div className="col-6">
                    <div className="small text-muted">Expected Date</div>
                    <div>{formatDate(selectedDelivery.expectedDate)}</div>
                  </div>
                  <div className="col-6">
                    <div className="small text-muted">Status</div>
                    <StatusBadge status={selectedDelivery.status} />
                  </div>
                  <div className="col-6">
                    <div className="small text-muted">Packages</div>
                    <div>{packageTotal(selectedDelivery)}</div>
                    <div className="small text-muted">
                      {packageSummary(selectedDelivery)}
                    </div>
                  </div>
                </div>

                <QrCodePanel
                  value={selectedDelivery.qrCode}
                  title="Delivery Confirmation QR"
                  downloadName={`delivery-${selectedDelivery.deliveryNo}-qr.png`}
                  size={200}
                />

                <div className="d-grid gap-2 mt-3">
                  <a
                    className="btn btn-outline-primary btn-sm"
                    href={selectedDelivery.qrCode}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <i className="bi bi-box-arrow-up-right me-1" /> Open confirmation page
                  </a>
                  <button
                    className="btn btn-outline-secondary btn-sm"
                    type="button"
                    onClick={handleCopyLink}
                  >
                    <i className="bi bi-clipboard me-1" /> {copied ? 'Copied!' : 'Copy link'}
                  </button>
                </div>

                {selectedDelivery.confirmedAt ? (
                  <p className="small text-muted mt-3 mb-0">
                    Confirmed {formatDate(selectedDelivery.confirmedAt)}
                  </p>
                ) : null}
                {selectedDelivery.confirmationPhoto ? (
                  <div className="mt-3">
                    <div className="small text-muted mb-1">Confirmation Photo</div>
                    <img
                      src={selectedDelivery.confirmationPhoto}
                      alt="Delivery confirmation"
                      className="img-fluid rounded border"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex flex-column align-items-center justify-content-center text-center py-5">
                <i className="bi bi-qr-code display-6 text-muted" />
                <h2 className="h6 mt-3">Delivery QR</h2>
                <p className="text-muted small mb-0">
                  Select a delivery to view its QR code and confirmation link.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showModal ? (
        <Modal
          title="Add Delivery"
          onClose={closeModal}
          size="lg"
          footer={
            <>
              <button
                className="btn btn-outline-danger me-auto"
                type="button"
                onClick={discardDraft}
              >
                Discard
              </button>
              <button className="btn btn-outline-secondary" type="button" onClick={closeModal}>
                Close
              </button>
              <button
                className="btn btn-primary"
                type="submit"
                form="delivery-form"
                data-testid="save-delivery"
              >
                Create Delivery
              </button>
            </>
          }
        >
          {draftRestored ? (
            <div className="alert alert-info py-2 small">
              Unsaved draft restored. Close keeps it; Discard removes it.
            </div>
          ) : null}
          {formError ? <div className="alert alert-danger py-2 small">{formError}</div> : null}
          <form id="delivery-form" onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label" htmlFor="delivery-project">
                  Project
                </label>
                <select
                  id="delivery-project"
                  className="form-select"
                  value={form.projectId}
                  onChange={(event) => handleProjectChange(event.target.value)}
                  required
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.refNo} · {project.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="delivery-number">
                  Delivery No.
                </label>
                <input
                  id="delivery-number"
                  className="form-control"
                  value={form.deliveryNo}
                  onChange={(event) =>
                    updateForm({ ...form, deliveryNo: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="delivery-expected-date">
                  Expected Date
                </label>
                <input
                  id="delivery-expected-date"
                  className="form-control"
                  type="date"
                  value={form.expectedDate}
                  onChange={(event) =>
                    updateForm({ ...form, expectedDate: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="delivery-status">
                  Status
                </label>
                <select
                  id="delivery-status"
                  className="form-select"
                  value={form.status}
                  onChange={(event) =>
                    updateForm({ ...form, status: event.target.value as DeliveryStatus })
                  }
                >
                  {DELIVERY_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12">
                <label className="form-label">Packages</label>
                {formPackages.length === 0 ? (
                  <p className="text-muted small mb-0">
                    Select a project with packages first.
                  </p>
                ) : (
                  <div
                    className="border rounded p-2"
                    style={{ maxHeight: '180px', overflowY: 'auto' }}
                  >
                    {formPackages.map((packageRecord) => {
                      const selected = form.packageIds.includes(packageRecord.id);
                      return (
                        <div
                          className="d-flex align-items-center justify-content-between gap-2 py-1"
                          key={packageRecord.id}
                        >
                          <div className="form-check mb-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`delivery-package-${packageRecord.id}`}
                              checked={selected}
                              onChange={() => togglePackage(packageRecord.id)}
                            />
                            <label
                              className="form-check-label"
                              htmlFor={`delivery-package-${packageRecord.id}`}
                            >
                              Package #{packageRecord.num} ({packageRecord.width} ×{' '}
                              {packageRecord.height} × {packageRecord.length})
                            </label>
                          </div>
                          {selected ? (
                            <div
                              className="input-group input-group-sm flex-shrink-0"
                              style={{ width: '110px' }}
                            >
                              <span className="input-group-text">Qty</span>
                              <input
                                className="form-control"
                                type="number"
                                min={1}
                                step={1}
                                aria-label={`Quantity for Package #${packageRecord.num}`}
                                data-testid={`delivery-package-qty-${packageRecord.id}`}
                                value={
                                  form.packageQuantities[packageRecord.id] ?? 1
                                }
                                onChange={(event) =>
                                  updatePackageQuantity(
                                    packageRecord.id,
                                    event.target.value,
                                  )
                                }
                              />
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
