import React from 'react';
import { BrandMark, DashboardIcon, ListIcon, LogoutIcon, PlusIcon } from './Icons.jsx';

export default function Sidebar({ user, view, onNavigate, onLogout }) {
  const navItems = [
    { key: 'Dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { key: 'Incidents', label: 'Incidents', icon: <ListIcon /> },
    ...(user.role === 'employee'
      ? [{ key: 'Report incident', label: 'Report incident', icon: <PlusIcon /> }]
      : []),
  ];

  const initials = (user.name || 'U')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside aria-label="Primary navigation">
      <div className="brand">
        <BrandMark />
        <span>IncidentFlow</span>
      </div>

      <small className="nav-label">WORKSPACE</small>
      <nav className="nav-links">
        {navItems.map((item) => {
          const isActive = view === item.key || (view === 'Details' && item.key === 'Incidents');
          return (
            <button
              key={item.key}
              type="button"
              className={`nav-btn ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="account">
        <div className="account-profile">
          <span className="avatar" aria-hidden="true">
            {initials}
          </span>
          <div className="account-meta">
            <strong className="account-name">{user.name}</strong>
            <small>{user.role}</small>
          </div>
        </div>
        <button type="button" className="signout-btn" onClick={onLogout}>
          <LogoutIcon />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
