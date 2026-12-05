import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const MENU_BY_ROLE = {
  EMPLOYEE: [
    { path: '/dashboard', label: 'Dashboard', icon: '▦' },
    { path: '/tickets/new', label: 'Create Ticket', icon: '+' },
    { path: '/tickets', label: 'My Tickets', icon: '▤' },
    { path: '/sla', label: 'SLA Monitor', icon: '◷' },
    { path: '/feedback', label: 'Feedback', icon: '★' },
  ],
  AGENT: [
    { path: '/dashboard', label: 'Dashboard', icon: '▦' },
    { path: '/tickets', label: 'Assigned Tickets', icon: '▤' },
    { path: '/sla', label: 'SLA Monitor', icon: '◷' },
    { path: '/feedback', label: 'My Feedback', icon: '★' },
  ],
  ADMIN: [
    { path: '/dashboard', label: 'Dashboard', icon: '▦' },
    { path: '/tickets', label: 'All Tickets', icon: '▤' },
    { path: '/agents', label: 'Agent Management', icon: '👥' },
    { path: '/sla', label: 'SLA Monitor', icon: '◷' },
    { path: '/feedback', label: 'Feedback Reports', icon: '★' },
  ],
};

function getPageTitle(pathname, role) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/tickets/new') return 'Create Ticket';
  if (pathname.startsWith('/tickets/')) return 'Ticket Details';
  if (pathname === '/tickets') {
    if (role === 'ADMIN') return 'All Tickets';
    if (role === 'AGENT') return 'Assigned Tickets';
    return 'My Tickets';
  }
  if (pathname === '/sla') return 'SLA Monitor';
  if (pathname === '/feedback') return role === 'ADMIN' ? 'Feedback Reports' : 'Feedback';
  if (pathname === '/agents') return 'Agent Management';
  return 'IT Support Portal';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role || 'EMPLOYEE';
  const menuItems = MENU_BY_ROLE[role] || MENU_BY_ROLE.EMPLOYEE;
  const pageTitle = getPageTitle(location.pathname, role);
  const initial = (user?.name || 'U').charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">◉</div>
          <h2>IT Support</h2>
          <p>Ticket & SLA System</p>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/tickets' || item.path === '/dashboard'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {role === 'EMPLOYEE' ? (
          <div className="sidebar-help">
            <div className="help-icon">🎧</div>
            <h3>Need Help?</h3>
            <p>Raise a ticket and track SLA in real time</p>
            <button type="button" onClick={() => navigate('/tickets/new')}>
              Get Support →
            </button>
          </div>
        ) : (
          <div className="sidebar-help">
            <div className="help-icon">{role === 'ADMIN' ? '🛡️' : '⚡'}</div>
            <h3>{role === 'ADMIN' ? 'Admin Console' : 'Agent Desk'}</h3>
            <p>
              {role === 'ADMIN'
                ? 'Assign tickets, manage agents & monitor SLAs'
                : 'Resolve assigned tickets before SLA deadlines'}
            </p>
            <button type="button" onClick={() => navigate('/tickets')}>
              View Queue →
            </button>
          </div>
        )}

        <div className="sidebar-footer">© 2026 IT Support System</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-label">IT SUPPORT PORTAL • {role}</span>
            <h3>{pageTitle}</h3>
          </div>

          <div className="profile">
            <span className={`role-pill role-pill-${role.toLowerCase()}`}>{role}</span>
            <div className="avatar">{initial}</div>
            <div className="profile-meta">
              <strong>{user?.name || 'User'}</strong>
              <p>{user?.email || ''}</p>
            </div>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
