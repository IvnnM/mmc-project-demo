import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { getDeliveries } from '../../data/queries/deliveries';
import { getItems } from '../../data/queries/items';
import { getPackages } from '../../data/queries/packages';
import { getProjectById } from '../../data/queries/projects';
import { formatCurrency, formatDate } from '../../utils/format';
import { calculateDeliveryProgress, calculateOutstanding } from '../../utils/kpis';

export default function OverviewPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const project = Number.isInteger(projectId) ? getProjectById(projectId) : undefined;

  if (!project) {
    return (
      <div className="container-xxl">
        <div className="alert alert-warning">
          Project not found. <Link to="/projects">Return to projects</Link>
        </div>
      </div>
    );
  }

  const packages = getPackages({ projectId: project.id });
  const deliveries = getDeliveries({ projectId: project.id });
  const items = getItems({ projectId: project.id });
  const deliveredCount = deliveries.filter(
    (delivery) =>
      delivery.status === 'Out for Delivery' || delivery.status === 'Confirmed',
  ).length;
  const progress = calculateDeliveryProgress(deliveries);
  const outstanding = calculateOutstanding(project);

  return (
    <div className="container-xxl">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <Link className="small text-decoration-none" to="/projects">
            <i className="bi bi-arrow-left me-1" /> Back to Projects
          </Link>
          <h1 className="h3 mt-2 mb-1">{project.name}</h1>
          <p className="text-muted mb-0">
            {project.refNo} · {project.agency}
          </p>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <StatusBadge status={project.status} />
          <Link className="btn btn-outline-secondary" to={`/projects/${project.id}/packages`}>
            <i className="bi bi-box-seam me-1" /> Packages ({packages.length})
          </Link>
          <Link className="btn btn-outline-primary" to="/deliveries">
            <i className="bi bi-truck me-1" /> Deliveries
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small text-uppercase">Contract Amount</div>
              <div className="h4 mt-2 mb-0">{formatCurrency(project.contractAmount)}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small text-uppercase">Approved Budget (ABC)</div>
              <div className="h4 mt-2 mb-0">{formatCurrency(project.abc)}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small text-uppercase">Outstanding</div>
              <div className={`h4 mt-2 mb-0 ${outstanding < 0 ? 'text-danger' : ''}`}>
                {formatCurrency(outstanding)}
              </div>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small text-uppercase">Delivery Progress</div>
              <div className="d-flex justify-content-between align-items-end mt-2">
                <div className="h4 mb-0" data-testid="overview-progress">
                  {progress}%
                </div>
                <div className="small text-muted">
                  {deliveredCount}/{deliveries.length} delivered
                </div>
              </div>
              <div className="progress mt-2" style={{ height: '6px' }}>
                <div
                  className="progress-bar"
                  role="progressbar"
                  style={{ width: `${progress}%` }}
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white">
              <h2 className="h6 mb-0">Project Details</h2>
            </div>
            <div className="card-body">
              <dl className="row mb-0">
                <dt className="col-sm-4 text-muted fw-normal">Reference No.</dt>
                <dd className="col-sm-8">{project.refNo}</dd>
                <dt className="col-sm-4 text-muted fw-normal">Agency</dt>
                <dd className="col-sm-8">{project.agency}</dd>
                <dt className="col-sm-4 text-muted fw-normal">Start Date</dt>
                <dd className="col-sm-8">{formatDate(project.startDate)}</dd>
                <dt className="col-sm-4 text-muted fw-normal">End Date</dt>
                <dd className="col-sm-8">{formatDate(project.endDate)}</dd>
                <dt className="col-sm-4 text-muted fw-normal">Key Stage</dt>
                <dd className="col-sm-8">{project.keystage ? 'Yes' : 'No'}</dd>
                <dt className="col-sm-4 text-muted fw-normal">Packages</dt>
                <dd className="col-sm-8">{packages.length}</dd>
                <dt className="col-sm-4 text-muted fw-normal">Items</dt>
                <dd className="col-sm-8 mb-0">{items.length}</dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <h2 className="h6 mb-0">Deliveries</h2>
              <Link className="small text-decoration-none" to="/deliveries">
                View all
              </Link>
            </div>
            <div className="card-body p-0">
              {deliveries.length === 0 ? (
                <p className="text-muted small p-3 mb-0">No deliveries recorded yet.</p>
              ) : (
                <ul className="list-group list-group-flush">
                  {deliveries.slice(0, 5).map((delivery) => (
                    <li
                      key={delivery.id}
                      className="list-group-item d-flex justify-content-between align-items-center gap-2"
                    >
                      <div>
                        <div className="fw-semibold small">{delivery.deliveryNo}</div>
                        <div className="text-muted small">
                          Expected {formatDate(delivery.expectedDate)}
                        </div>
                      </div>
                      <StatusBadge status={delivery.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
