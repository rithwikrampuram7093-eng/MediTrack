import { useState } from 'react';
import {
  CloseIcon,
  BuildingIcon,
  DashboardIcon,
  DoctorIcon,
  LogoIcon,
  LogoutIcon,
  MenuIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from './Icons';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'patients', label: 'Patients', icon: UsersIcon },
  { id: 'add-patient', label: 'Add Patient', icon: UserPlusIcon },
  { id: 'doctors', label: 'Doctors', icon: DoctorIcon },
  { id: 'profile', label: 'My Profile', icon: UserIcon },
];

export function Layout({ user, currentRoute, onNavigate, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems =
    user?.role === 'admin'
      ? [
          ...NAV_ITEMS.slice(0, 3),
          { id: 'departments', label: 'Departments', icon: BuildingIcon },
          ...NAV_ITEMS.slice(3),
        ]
      : NAV_ITEMS;

  const handleNav = (route) => {
    setMenuOpen(false);
    onNavigate(route);
  };

  const activeNav =
    currentRoute === 'edit-patient'
      ? 'patients'
      : currentRoute.startsWith('doctor-')
        ? 'doctors'
        : currentRoute;

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="app-shell">
      {menuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-button"
            onClick={() => handleNav('dashboard')}
          >
            <span className="brand-mark">
              <LogoIcon className="icon" />
            </span>
            <span className="brand-text">
              <span className="brand-name">MediTrack</span>
              <span className="brand-sub">Patient Records</span>
            </span>
          </button>
          <button
            type="button"
            className="icon-button mobile-only"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-link ${activeNav === id ? 'active' : ''}`}
              onClick={() => handleNav(id)}
              aria-current={activeNav === id ? 'page' : undefined}
            >
              <Icon className="icon" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="user-meta">
              <div className="user-name" title={user?.name || ''}>
                {user?.name || 'User'}
              </div>
              <div className="user-role">{user?.role || 'patient'}</div>
            </div>
          </div>

          <button
            type="button"
            className="nav-link logout-button"
            onClick={onLogout}
          >
            <LogoutIcon className="icon" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <MenuIcon />
          </button>
          <span className="mobile-brand">MediTrack</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLogout}
          >
            Log out
          </button>
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
