import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import '../App.css';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'demo.admin@itsupport.com',
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '',
  },
  {
    label: 'Agent',
    email: 'demo.agent@itsupport.com',
    password: import.meta.env.VITE_DEMO_AGENT_PASSWORD || '',
  },
  {
    label: 'Employee',
    email: 'demo.employee@itsupport.com',
    password: import.meta.env.VITE_DEMO_EMPLOYEE_PASSWORD || '',
  },
];

function AuthScreen({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    navigate(nextMode === 'login' ? '/login' : '/register', { replace: true });
  };

  const applyDemoAccount = (account) => {
    setMode('login');
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email.trim(), password);
        showToast(`Welcome back, ${user.name}!`, 'success');
        navigate('/dashboard');
      } else {
        await register(name.trim(), email.trim(), password);
        const user = await login(email.trim(), password);
        showToast(`Account created! Welcome, ${user.name}!`, 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      setError(
        err.message || (mode === 'login' ? 'Invalid email or password' : 'Registration failed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand-mark">
          <div className="brand-mark-icon">◉</div>
          <span>IT Support Portal</span>
        </div>

        <div className="auth-hero-copy">
          <h1>Smart IT ticket resolution with live SLA tracking.</h1>
          <p>
            Raise support tickets, assign agents, monitor response &amp; resolution SLAs, and
            collect service feedback from one unified workspace.
          </p>
          <div className="hero-feature-list">
            <div className="hero-feature">
              <strong>Live SLA Deadlines:</strong> Automatic response &amp; resolution targets for
              Low, Medium, High, and Critical tickets.
            </div>
            <div className="hero-feature">
              <strong>Automated Breach Monitor:</strong> Background SLA scheduler flags overdue
              tickets and tracks compliance in real time.
            </div>
            <div className="hero-feature">
              <strong>Role-Based Portals:</strong> Dedicated dashboards for Employees, Support
              Agents, and Admins.
            </div>
          </div>
        </div>

        <div className="auth-tech-stack">
          Java 23 · Spring Boot 4 · MongoDB · JWT Security · React 19
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create Account
            </button>
          </div>

          {error && <div className="alert-error">{error}</div>}

          <form className="form-stack" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="e.g. Bhumi Chandil"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email">Work Email</label>
              <input
                id="auth-email"
                type="email"
                placeholder="name@itsupport.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder={
                  mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'
                }
                minLength={mode === 'register' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="login-button" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to IT Support'
                  : 'Register as Employee'}
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-box-title">Quick Demo Credentials</div>
            <div className="demo-pills">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  className="demo-pill"
                  onClick={() => applyDemoAccount(acc)}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Login({ initialMode = 'login' }) {
  return <AuthScreen key={initialMode} initialMode={initialMode} />;
}
