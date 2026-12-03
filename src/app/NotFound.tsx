import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
      <div className="card border-0 shadow-sm text-center" style={{ maxWidth: '480px' }}>
        <div className="card-body p-5">
          <i className="bi bi-compass display-5 text-muted" />
          <h1 className="h3 mt-3">Page not found</h1>
          <p className="text-muted">
            The page you are looking for does not exist or may have been moved.
          </p>
          <Link className="btn btn-primary" to="/">
            Return to the tracker
          </Link>
        </div>
      </div>
    </div>
  );
}
