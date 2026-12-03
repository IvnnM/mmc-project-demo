import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import {
  addProject,
  deleteProject,
  getProjectDeleteSummary,
  getProjects,
  updateProject,
} from '../../data/queries/projects';
import { useDraftForm } from '../../hooks/useDraftForm';
import type { Project, ProjectStatus } from '../../types/entities';
import { clearDraft, draftKeys } from '../../utils/drafts';
import { formatCurrency, formatDate } from '../../utils/format';

const PAGE_SIZE = 10;
const PROJECT_STATUSES: ProjectStatus[] = [
  'Pending',
  'Ongoing',
  'Delivered',
  'Completed',
  'Cancelled',
];

interface ProjectFormState {
  refNo: string;
  name: string;
  agency: string;
  contractAmount: string;
  abc: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  keystage: boolean;
}

const EMPTY_FORM: ProjectFormState = {
  refNo: '',
  name: '',
  agency: '',
  contractAmount: '',
  abc: '',
  startDate: '',
  endDate: '',
  status: 'Pending',
  keystage: false,
};

function projectToForm(project: Project): ProjectFormState {
  return {
    refNo: project.refNo,
    name: project.name,
    agency: project.agency,
    contractAmount: String(project.contractAmount),
    abc: String(project.abc),
    startDate: project.startDate,
    endDate: project.endDate,
    status: project.status,
    keystage: project.keystage,
  };
}

export default function ProjectsPage() {
  const { canWrite } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [agencies, setAgencies] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | ProjectStatus>('');
  const [agencyFilter, setAgencyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const {
    form,
    update: updateForm,
    load: loadForm,
    clear: clearForm,
    draftRestored,
  } = useDraftForm<ProjectFormState>({ ...EMPTY_FORM });
  const [modalError, setModalError] = useState('');

  const refresh = useCallback(() => {
    const allProjects = getProjects();
    setAgencies(
      Array.from(new Set(allProjects.map((project) => project.agency).filter(Boolean))).sort(),
    );
    setProjects(
      getProjects({
        status: statusFilter || undefined,
        agency: agencyFilter || undefined,
        search: search || undefined,
      }),
    );
  }, [statusFilter, agencyFilter, search]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, agencyFilter, search]);

  const totalPages = Math.max(1, Math.ceil(projects.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleProjects = projects.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const openAdd = () => {
    setEditing(null);
    loadForm(draftKeys.projectAdd, { ...EMPTY_FORM });
    setModalError('');
    setShowModal(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    loadForm(draftKeys.projectEdit(project.id), projectToForm(project));
    setModalError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setModalError('');
    setShowModal(false);
  };

  const discardDraft = () => {
    clearForm({ ...EMPTY_FORM });
    setEditing(null);
    setModalError('');
    setShowModal(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setModalError('');

    const contractAmount = Number(form.contractAmount);
    const abc = Number(form.abc);

    if (!form.refNo.trim() || !form.name.trim() || !form.agency.trim()) {
      setModalError('Reference number, project name, and agency are required.');
      return;
    }
    if (!form.startDate || !form.endDate) {
      setModalError('Start and end dates are required.');
      return;
    }
    if (form.endDate < form.startDate) {
      setModalError('The end date cannot be earlier than the start date.');
      return;
    }
    if (!Number.isFinite(contractAmount) || contractAmount < 0) {
      setModalError('Contract amount must be a valid non-negative number.');
      return;
    }
    if (!Number.isFinite(abc) || abc < 0) {
      setModalError('ABC must be a valid non-negative number.');
      return;
    }

    const payload = {
      refNo: form.refNo.trim(),
      name: form.name.trim(),
      agency: form.agency.trim(),
      contractAmount,
      abc,
      startDate: form.startDate,
      endDate: form.endDate,
      status: form.status,
      keystage: form.keystage,
    };

    try {
      if (editing) {
        updateProject(editing.id, payload);
      } else {
        addProject(payload);
      }
      clearForm({ ...EMPTY_FORM });
      setEditing(null);
      setShowModal(false);
      refresh();
    } catch (error) {
      setModalError(error instanceof Error ? error.message : 'Unable to save the project.');
    }
  };

  const handleDelete = (project: Project) => {
    if (!canWrite) return;

    const summary = getProjectDeleteSummary(project.id);
    const confirmed = window.confirm(
      `Delete “${project.name}”? This will also delete ${summary.packages} package(s), ` +
        `${summary.items} item(s), ${summary.deliveries} delivery(ies), ` +
        `${summary.stockTransactions} stock transaction(s), and ` +
        `${summary.confirmationPhotos} confirmation photo(s).`,
    );
    if (!confirmed) return;

    try {
      deleteProject(project.id);
      clearDraft(draftKeys.projectEdit(project.id));
      refresh();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to delete the project.');
    }
  };

  const resetFilters = () => {
    setStatusFilter('');
    setAgencyFilter('');
    setSearch('');
  };

  return (
    <div className="container-xxl">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Projects</h1>
          <p className="text-muted mb-0">
            Track procurement projects, packages, deliveries, and inventory.
          </p>
        </div>
        {canWrite ? (
          <button
            className="btn btn-primary"
            type="button"
            onClick={openAdd}
            data-testid="add-project"
          >
            <i className="bi bi-plus-lg me-1" /> Add Project
          </button>
        ) : (
          <span className="badge text-bg-warning align-self-center">Read-only mode</span>
        )}
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-12 col-md-3">
              <label className="form-label small text-muted" htmlFor="project-search">
                Search
              </label>
              <input
                id="project-search"
                className="form-control"
                placeholder="Ref no, name, or agency"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small text-muted" htmlFor="project-status-filter">
                Status
              </label>
              <select
                id="project-status-filter"
                className="form-select"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as '' | ProjectStatus)
                }
              >
                <option value="">All statuses</option>
                {PROJECT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label small text-muted" htmlFor="project-agency-filter">
                Agency
              </label>
              <select
                id="project-agency-filter"
                className="form-select"
                value={agencyFilter}
                onChange={(event) => setAgencyFilter(event.target.value)}
              >
                <option value="">All agencies</option>
                {agencies.map((agency) => (
                  <option key={agency} value={agency}>
                    {agency}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-2">
              <button className="btn btn-outline-secondary w-100" type="button" onClick={resetFilters}>
                <i className="bi bi-arrow-counterclockwise me-1" /> Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {visibleProjects.length === 0 ? (
            <div className="text-center py-5 px-3">
              <i className="bi bi-folder2-open display-6 text-muted" />
              <p className="mt-3 mb-1 fw-semibold">No projects found</p>
              <p className="text-muted mb-3">
                {projects.length === 0
                  ? 'Create your first project to get started.'
                  : 'Try changing or resetting the filters.'}
              </p>
              {canWrite && projects.length === 0 ? (
                <button className="btn btn-primary btn-sm" type="button" onClick={openAdd}>
                  Add Project
                </button>
              ) : null}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Project</th>
                    <th>Agency</th>
                    <th className="text-end">Contract</th>
                    <th className="text-end">ABC</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProjects.map((project) => (
                    <tr key={project.id} data-testid={`project-row-${project.id}`}>
                      <td>
                        <div className="fw-semibold">{project.refNo}</div>
                        <div className="small text-muted">{project.name}</div>
                      </td>
                      <td>{project.agency}</td>
                      <td className="text-end">{formatCurrency(project.contractAmount)}</td>
                      <td className="text-end">{formatCurrency(project.abc)}</td>
                      <td>{formatDate(project.startDate)}</td>
                      <td>{formatDate(project.endDate)}</td>
                      <td>
                        <StatusBadge status={project.status} />
                      </td>
                      <td className="text-end text-nowrap">
                        <Link
                          className="btn btn-sm btn-outline-primary me-1"
                          to={`/projects/${project.id}/overview`}
                        >
                          Overview
                        </Link>
                        <Link
                          className="btn btn-sm btn-outline-secondary me-1"
                          to={`/projects/${project.id}/packages`}
                        >
                          Packages
                        </Link>
                        {canWrite ? (
                          <>
                            <button
                              className="btn btn-sm btn-outline-dark me-1"
                              type="button"
                              onClick={() => openEdit(project)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              type="button"
                              onClick={() => handleDelete(project)}
                            >
                              Delete
                            </button>
                          </>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span className="small text-muted">
            {projects.length === 0
              ? '0 projects'
              : `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  currentPage * PAGE_SIZE,
                  projects.length,
                )} of ${projects.length}`}
          </span>
          {totalPages > 1 ? (
            <nav aria-label="Project pagination">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item${currentPage === 1 ? ' disabled' : ''}`}>
                  <button
                    className="page-link"
                    type="button"
                    onClick={() => setPage(Math.max(1, currentPage - 1))}
                  >
                    Previous
                  </button>
                </li>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <li
                      key={pageNumber}
                      className={`page-item${pageNumber === currentPage ? ' active' : ''}`}
                    >
                      <button
                        className="page-link"
                        type="button"
                        onClick={() => setPage(pageNumber)}
                      >
                        {pageNumber}
                      </button>
                    </li>
                  ),
                )}
                <li className={`page-item${currentPage === totalPages ? ' disabled' : ''}`}>
                  <button
                    className="page-link"
                    type="button"
                    onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  >
                    Next
                  </button>
                </li>
              </ul>
            </nav>
          ) : null}
        </div>
      </div>

      {showModal ? (
        <Modal
          title={editing ? 'Edit Project' : 'Add Project'}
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
                form="project-form"
                data-testid="save-project"
              >
                {editing ? 'Save Changes' : 'Create Project'}
              </button>
            </>
          }
        >
          {draftRestored ? (
            <div className="alert alert-info py-2 small">
              Unsaved draft restored. Close keeps it; Discard removes it.
            </div>
          ) : null}
          {modalError ? <div className="alert alert-danger py-2 small">{modalError}</div> : null}
          <form id="project-form" onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label" htmlFor="project-ref-no">
                  Reference No.
                </label>
                <input
                  id="project-ref-no"
                  className="form-control"
                  value={form.refNo}
                  onChange={(event) => updateForm({ ...form, refNo: event.target.value })}
                  required
                />
              </div>
              <div className="col-12 col-md-8">
                <label className="form-label" htmlFor="project-name">
                  Project Name
                </label>
                <input
                  id="project-name"
                  className="form-control"
                  value={form.name}
                  onChange={(event) => updateForm({ ...form, name: event.target.value })}
                  required
                />
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="project-agency">
                  Agency
                </label>
                <input
                  id="project-agency"
                  className="form-control"
                  value={form.agency}
                  onChange={(event) => updateForm({ ...form, agency: event.target.value })}
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="project-contract">
                  Contract Amount
                </label>
                <input
                  id="project-contract"
                  className="form-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.contractAmount}
                  onChange={(event) =>
                    updateForm({ ...form, contractAmount: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="project-abc">
                  Approved Budget for the Contract (ABC)
                </label>
                <input
                  id="project-abc"
                  className="form-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.abc}
                  onChange={(event) => updateForm({ ...form, abc: event.target.value })}
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="project-start">
                  Start Date
                </label>
                <input
                  id="project-start"
                  className="form-control"
                  type="date"
                  value={form.startDate}
                  onChange={(event) =>
                    updateForm({ ...form, startDate: event.target.value })
                  }
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="project-end">
                  End Date
                </label>
                <input
                  id="project-end"
                  className="form-control"
                  type="date"
                  value={form.endDate}
                  onChange={(event) => updateForm({ ...form, endDate: event.target.value })}
                  required
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="project-status">
                  Status
                </label>
                <select
                  id="project-status"
                  className="form-select"
                  value={form.status}
                  onChange={(event) =>
                    updateForm({ ...form, status: event.target.value as ProjectStatus })
                  }
                >
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-6 d-flex align-items-end">
                <div className="form-check mb-2">
                  <input
                    id="project-keystage"
                    className="form-check-input"
                    type="checkbox"
                    checked={form.keystage}
                    onChange={(event) =>
                      updateForm({ ...form, keystage: event.target.checked })
                    }
                  />
                  <label className="form-check-label" htmlFor="project-keystage">
                    Key stage project
                  </label>
                </div>
              </div>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
