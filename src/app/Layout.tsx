import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { canAccess, canWrite, ROLE_OPTIONS, ROLES } from '../auth/roles';
import { Modal } from '../components/Modal';
import Tour from '../features/onboarding/Tour';
import type { Role } from '../types/entities';

const NAV_ITEMS = [
  { key: 'projects', label: 'Projects', to: '/projects' },
  { key: 'deliveries', label: 'Deliveries', to: '/deliveries' },
  { key: 'scan', label: 'Scan Package', to: '/scan' },
];

export default function Layout() {
  const { session, role, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  if (!session || !role) return null;

  const navItems = NAV_ITEMS.filter((item) => canAccess(role, item.key));

  const closeLogoutConfirm = () => setShowLogoutConfirm(false);

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
        <div className="container-xxl flex-wrap gap-2">
          <NavLink className="navbar-brand d-flex align-items-center gap-2" to="/projects">
            <i className="bi bi-box-seam" />
            <span>PhilGEPS Tracker</span>
          </NavLink>

          <ul className="navbar-nav flex-row flex-wrap gap-1 me-auto">
            {navItems.map((item) => (
              <li className="nav-item" key={item.key}>
                <NavLink
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  to={item.to}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="badge text-bg-light">{ROLES[role].name}</span>
            {!canWrite(role) ? <span className="badge text-bg-warning">Read-only</span> : null}
            <label className="text-white-50 small mb-0" htmlFor="role-switch">
              Role
            </label>
            <select
              id="role-switch"
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={role}
              onChange={(event) => switchRole(event.target.value as Role)}
              data-testid="role-switch"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {ROLES[option].name}
                </option>
              ))}
            </select>
            <button
              className="btn btn-outline-light btn-sm"
              type="button"
              onClick={() => window.dispatchEvent(new Event('mmc-tour:restart'))}
              data-testid="tour-help"
            >
              <i className="bi bi-question-circle me-1" /> Tour
            </button>
            <button
              className="btn btn-outline-light btn-sm"
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              data-testid="logout"
            >
              <i className="bi bi-box-arrow-right me-1" /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-grow-1 py-4">
        <Outlet />
      </main>
      <Tour />

      <footer className="border-top bg-white py-3">
        <div className="container-xxl d-flex flex-wrap justify-content-between gap-2 small text-muted">
          <span>PhilGEPS Procurement Tracker</span>
          <span>
            Signed in as {ROLES[role].name} · Data stored in this browser
          </span>
        </div>
      </footer>

      {showLogoutConfirm ? (
        <Modal
          title="Logout and reset data?"
          onClose={closeLogoutConfirm}
          footer={
            <>
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={closeLogoutConfirm}
              >
                Keep data
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={confirmLogout}
                data-testid="confirm-logout"
              >
                Logout and reset
              </button>
            </>
          }
        >
          <p>Logging out will permanently delete the changes you made in this browser:</p>
          <ul className="small mb-3">
            <li>Projects, packages, items, and stock transactions</li>
            <li>Deliveries and confirmation photos</li>
            <li>Unsaved form drafts</li>
          </ul>
          <p className="mb-0">
            The initial demo data will be restored. Your added or edited records cannot be
            recovered.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
