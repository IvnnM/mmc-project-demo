import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Modal } from '../../components/Modal';
import { QrCodePanel } from '../../components/QrCodePanel';
import { addItem, deleteItem, getItems } from '../../data/queries/items';
import { addPackage, deletePackage, getPackages } from '../../data/queries/packages';
import { getProjectById } from '../../data/queries/projects';
import { getStockOnHand } from '../../data/queries/stockTransactions';
import { useDraftForm } from '../../hooks/useDraftForm';
import type { Item, Package, Project } from '../../types/entities';
import { clearDraft, draftKeys } from '../../utils/drafts';
import { formatCurrency, formatDate } from '../../utils/format';

interface PackageFormState {
  num: string;
  width: string;
  height: string;
  length: string;
}

interface ItemFormState {
  name: string;
  unit: string;
  quantity: string;
  unitCost: string;
}

const EMPTY_PACKAGE_FORM: PackageFormState = {
  num: '',
  width: '',
  height: '',
  length: '',
};

const EMPTY_ITEM_FORM: ItemFormState = {
  name: '',
  unit: '',
  quantity: '',
  unitCost: '',
};

export default function PackagesPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const { canWrite } = useAuth();

  const [project, setProject] = useState<Project | undefined>();
  const [packages, setPackages] = useState<Package[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [showPackageModal, setShowPackageModal] = useState(false);
  const {
    form: packageForm,
    update: updatePackageForm,
    load: loadPackageForm,
    clear: clearPackageForm,
    draftRestored: packageDraftRestored,
  } = useDraftForm<PackageFormState>({ ...EMPTY_PACKAGE_FORM });
  const [packageError, setPackageError] = useState('');
  const {
    form: itemForm,
    update: updateItemForm,
    load: loadItemForm,
    reset: resetItemForm,
    clear: clearItemForm,
    draftRestored: itemDraftRestored,
  } = useDraftForm<ItemFormState>({ ...EMPTY_ITEM_FORM });
  const [itemError, setItemError] = useState('');
  const [actionError, setActionError] = useState('');

  const refreshPackages = useCallback(() => {
    setPackages(getPackages({ projectId }));
  }, [projectId]);

  useEffect(() => {
    setProject(Number.isInteger(projectId) ? getProjectById(projectId) : undefined);
    refreshPackages();
    setSelectedPackage(null);
  }, [projectId, refreshPackages]);

  useEffect(() => {
    if (!selectedPackage) {
      setItems([]);
      loadItemForm(null, { ...EMPTY_ITEM_FORM });
      setItemError('');
      return;
    }
    setItems(getItems({ packageId: selectedPackage.id }));
    loadItemForm(draftKeys.itemAdd(selectedPackage.id), { ...EMPTY_ITEM_FORM });
    setItemError('');
  }, [selectedPackage, loadItemForm]);

  const openAddPackage = () => {
    loadPackageForm(draftKeys.packageAdd(projectId), { ...EMPTY_PACKAGE_FORM });
    setPackageError('');
    setShowPackageModal(true);
  };

  const closePackageModal = () => {
    setPackageError('');
    setShowPackageModal(false);
  };

  const discardPackageDraft = () => {
    clearPackageForm({ ...EMPTY_PACKAGE_FORM });
    setPackageError('');
    setShowPackageModal(false);
  };

  const handleAddPackage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPackageError('');

    const num = Number(packageForm.num);
    const width = Number(packageForm.width);
    const height = Number(packageForm.height);
    const length = Number(packageForm.length);

    if (!Number.isInteger(num) || num <= 0) {
      setPackageError('Package number must be a positive whole number.');
      return;
    }
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      !Number.isFinite(length) ||
      width <= 0 ||
      height <= 0 ||
      length <= 0
    ) {
      setPackageError('Width, height, and length must be positive numbers.');
      return;
    }

    try {
      addPackage({ projectId, num, width, height, length });
      setShowPackageModal(false);
      clearPackageForm({ ...EMPTY_PACKAGE_FORM });
      refreshPackages();
    } catch (error) {
      setPackageError(error instanceof Error ? error.message : 'Unable to add the package.');
    }
  };

  const handleAddItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPackage) return;
    setItemError('');

    const quantity = Number(itemForm.quantity);
    const unitCost = itemForm.unitCost.trim() === '' ? 0 : Number(itemForm.unitCost);

    if (!itemForm.name.trim() || !itemForm.unit.trim()) {
      setItemError('Item name and unit are required.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 0) {
      setItemError('Item quantity must be zero or greater.');
      return;
    }
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      setItemError('Item unit cost must be zero or greater.');
      return;
    }

    try {
      addItem({
        packageId: selectedPackage.id,
        name: itemForm.name.trim(),
        unit: itemForm.unit.trim(),
        quantity,
        unitCost,
      });
      setItems(getItems({ packageId: selectedPackage.id }));
      clearItemForm({ ...EMPTY_ITEM_FORM });
      setActionError('');
    } catch (error) {
      setItemError(error instanceof Error ? error.message : 'Unable to add the item.');
    }
  };

  const handleDeletePackage = (packageRecord: Package) => {
    if (!canWrite) return;
    if (
      !window.confirm(
        `Delete package #${packageRecord.num}? Its items and stock history will also be removed.`,
      )
    ) {
      return;
    }

    try {
      deletePackage(packageRecord.id);
      clearDraft(draftKeys.itemAdd(packageRecord.id));
      if (selectedPackage?.id === packageRecord.id) setSelectedPackage(null);
      setActionError('');
      refreshPackages();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete the package.');
    }
  };

  const handleDeleteItem = (item: Item) => {
    if (!canWrite || !selectedPackage) return;
    if (!window.confirm(`Delete “${item.name}” from this package?`)) return;

    try {
      deleteItem(item.id);
      setItems(getItems({ packageId: selectedPackage.id }));
      setActionError('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete the item.');
    }
  };

  if (!project) {
    return (
      <div className="container-xxl">
        <div className="alert alert-warning">
          Project not found. <Link to="/projects">Return to projects</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-xxl">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <Link className="small text-decoration-none" to={`/projects/${project.id}/overview`}>
            <i className="bi bi-arrow-left me-1" /> Back to Overview
          </Link>
          <h1 className="h3 mt-2 mb-1">Packages & Items</h1>
          <p className="text-muted mb-0">
            {project.refNo} · {project.name}
          </p>
        </div>
        {canWrite ? (
          <button
            className="btn btn-primary"
            type="button"
            onClick={openAddPackage}
            data-testid="add-package"
          >
            <i className="bi bi-plus-lg me-1" /> Add Package
          </button>
        ) : (
          <span className="badge text-bg-warning align-self-center">Read-only mode</span>
        )}
      </div>

      {actionError ? <div className="alert alert-danger py-2 small">{actionError}</div> : null}

      <div className="row g-4">
        <div className="col-12 col-xl-7">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <h2 className="h6 mb-0">Packages ({packages.length})</h2>
              <span className="small text-muted">Select a package to manage items and QR.</span>
            </div>
            <div className="card-body p-0">
              {packages.length === 0 ? (
                <div className="text-center py-5 px-3">
                  <i className="bi bi-box-seam display-6 text-muted" />
                  <p className="mt-3 mb-1 fw-semibold">No packages yet</p>
                  <p className="text-muted mb-0">Add a package to begin tracking items.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Package</th>
                        <th>Dimensions (W × H × L)</th>
                        <th className="text-end">Items</th>
                        <th>Created</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {packages.map((packageRecord) => {
                        const packageItems = getItems({ packageId: packageRecord.id });
                        return (
                          <tr
                            key={packageRecord.id}
                            className={selectedPackage?.id === packageRecord.id ? 'table-primary' : ''}
                            data-testid={`package-row-${packageRecord.id}`}
                          >
                            <td className="fw-semibold">#{packageRecord.num}</td>
                            <td>
                              {packageRecord.width} × {packageRecord.height} × {packageRecord.length}
                            </td>
                            <td className="text-end">{packageItems.length}</td>
                            <td>{formatDate(packageRecord.createdAt)}</td>
                            <td className="text-end text-nowrap">
                              <button
                                className="btn btn-sm btn-outline-primary me-1"
                                type="button"
                                onClick={() => setSelectedPackage(packageRecord)}
                              >
                                View
                              </button>
                              {canWrite ? (
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  type="button"
                                  onClick={() => handleDeletePackage(packageRecord)}
                                >
                                  Delete
                                </button>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          {selectedPackage ? (
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h2 className="h6 mb-0">Package #{selectedPackage.num}</h2>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  type="button"
                  onClick={() => setSelectedPackage(null)}
                >
                  Close
                </button>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <div className="small text-muted">Dimensions</div>
                    <div>
                      {selectedPackage.width} × {selectedPackage.height} × {selectedPackage.length}
                    </div>
                    <div className="small text-muted mt-3">Created</div>
                    <div>{formatDate(selectedPackage.createdAt)}</div>
                  </div>
                  <div className="col-12 col-md-6">
                    <QrCodePanel
                      value={selectedPackage.qrCode}
                      title="Package QR"
                      downloadName={`package-${selectedPackage.num}-qr.png`}
                      size={160}
                    />
                  </div>
                </div>

                <hr />

                <h3 className="h6">Items ({items.length})</h3>
                {items.length === 0 ? (
                  <p className="text-muted small">No items in this package yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm align-middle">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th className="text-end">Qty / Package</th>
                          <th className="text-end">On Hand</th>
                          <th className="text-end">Unit Cost</th>
                          {canWrite ? <th className="text-end">Action</th> : null}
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
                            <td className="text-end">{getStockOnHand(item.id)}</td>
                            <td className="text-end">{formatCurrency(item.unitCost)}</td>
                            {canWrite ? (
                              <td className="text-end">
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  type="button"
                                  onClick={() => handleDeleteItem(item)}
                                >
                                  Delete
                                </button>
                              </td>
                            ) : null}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {canWrite ? (
                  <>
                    <hr />
                    <h3 className="h6">Add Item</h3>
                    {itemDraftRestored ? (
                      <div className="alert alert-info py-2 small d-flex justify-content-between align-items-center gap-2">
                        <span>Unsaved draft restored.</span>
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          type="button"
                          onClick={() => resetItemForm({ ...EMPTY_ITEM_FORM })}
                        >
                          Clear
                        </button>
                      </div>
                    ) : null}
                    {itemError ? (
                      <div className="alert alert-danger py-2 small">{itemError}</div>
                    ) : null}
                    <form onSubmit={handleAddItem} data-testid="add-item-form">
                      <div className="row g-2">
                        <div className="col-12">
                          <label className="form-label small" htmlFor="item-name">
                            Item Name
                          </label>
                          <input
                            id="item-name"
                            className="form-control form-control-sm"
                            value={itemForm.name}
                            onChange={(event) =>
                              updateItemForm({ ...itemForm, name: event.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label small" htmlFor="item-unit">
                            Unit
                          </label>
                          <input
                            id="item-unit"
                            className="form-control form-control-sm"
                            value={itemForm.unit}
                            onChange={(event) =>
                              updateItemForm({ ...itemForm, unit: event.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label small" htmlFor="item-quantity">
                            Qty / Package
                          </label>
                          <input
                            id="item-quantity"
                            className="form-control form-control-sm"
                            type="number"
                            min="0"
                            step="1"
                            value={itemForm.quantity}
                            onChange={(event) =>
                              updateItemForm({ ...itemForm, quantity: event.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label small" htmlFor="item-unit-cost">
                            Unit Cost
                          </label>
                          <input
                            id="item-unit-cost"
                            className="form-control form-control-sm"
                            type="number"
                            min="0"
                            step="0.01"
                            value={itemForm.unitCost}
                            onChange={(event) =>
                              updateItemForm({ ...itemForm, unitCost: event.target.value })
                            }
                          />
                        </div>
                        <div className="col-6 d-flex align-items-end">
                          <button
                            className="btn btn-sm btn-primary w-100"
                            type="submit"
                            data-testid="save-item"
                          >
                            Add Item
                          </button>
                        </div>
                      </div>
                    </form>
                  </>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex flex-column align-items-center justify-content-center text-center py-5">
                <i className="bi bi-qr-code display-6 text-muted" />
                <h2 className="h6 mt-3">Package details</h2>
                <p className="text-muted small mb-0">
                  Select a package from the list to view its QR code and manage items.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPackageModal ? (
        <Modal
          title="Add Package"
          onClose={closePackageModal}
          footer={
            <>
              <button
                className="btn btn-outline-danger me-auto"
                type="button"
                onClick={discardPackageDraft}
              >
                Discard
              </button>
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={closePackageModal}
              >
                Close
              </button>
              <button
                className="btn btn-primary"
                type="submit"
                form="package-form"
                data-testid="save-package"
              >
                Create Package
              </button>
            </>
          }
        >
          {packageDraftRestored ? (
            <div className="alert alert-info py-2 small">
              Unsaved draft restored. Close keeps it; Discard removes it.
            </div>
          ) : null}
          {packageError ? (
            <div className="alert alert-danger py-2 small">{packageError}</div>
          ) : null}
          <form id="package-form" onSubmit={handleAddPackage}>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label" htmlFor="package-number">
                  Package Number
                </label>
                <input
                  id="package-number"
                  className="form-control"
                  type="number"
                  min="1"
                  step="1"
                  value={packageForm.num}
                  onChange={(event) =>
                    updatePackageForm({ ...packageForm, num: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-4">
                <label className="form-label" htmlFor="package-width">
                  Width
                </label>
                <input
                  id="package-width"
                  className="form-control"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={packageForm.width}
                  onChange={(event) =>
                    updatePackageForm({ ...packageForm, width: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-4">
                <label className="form-label" htmlFor="package-height">
                  Height
                </label>
                <input
                  id="package-height"
                  className="form-control"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={packageForm.height}
                  onChange={(event) =>
                    updatePackageForm({ ...packageForm, height: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-4">
                <label className="form-label" htmlFor="package-length">
                  Length
                </label>
                <input
                  id="package-length"
                  className="form-control"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={packageForm.length}
                  onChange={(event) =>
                    updatePackageForm({ ...packageForm, length: event.target.value })
                  }
                  required
                />
              </div>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
