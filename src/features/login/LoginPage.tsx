import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { DEFAULT_CREDENTIALS } from '../../auth/roles';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>(DEFAULT_CREDENTIALS.email);
  const [password, setPassword] = useState<string>(DEFAULT_CREDENTIALS.password);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/projects', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!login(email, password)) {
      setError('Invalid credentials. Use the default demo account shown below.');
      return;
    }

    navigate('/projects', { replace: true });
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
      <div className="card shadow-sm border-0" style={{ maxWidth: '440px', width: '100%' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="display-6 text-primary mb-2">
              <i className="bi bi-box-seam" />
            </div>
            <h1 className="h3 mb-1">PhilGEPS Tracker</h1>
            <p className="text-muted mb-0">Procurement and delivery monitoring</p>
          </div>

          {error ? <div className="alert alert-danger py-2 small">{error}</div> : null}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="login-email">
                Email address
              </label>
              <input
                id="login-email"
                className="form-control"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                className="form-control"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            <button className="btn btn-primary w-100" type="submit">
              Sign in
            </button>
          </form>

          <div className="alert alert-info small mt-4 mb-0">
            <strong>Default demo account</strong>
            <br />
            Email: <code>{DEFAULT_CREDENTIALS.email}</code>
            <br />
            Password: <code>{DEFAULT_CREDENTIALS.password}</code>
          </div>
        </div>
      </div>
    </div>
  );
}
