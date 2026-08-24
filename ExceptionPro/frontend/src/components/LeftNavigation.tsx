import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface LeftNavigationProps {
  activePage: 'home' | 'profile' | 'partners' | 'catalogue' | 'requisition' | 'request-notification' | 'collaboration-requisition' | 'collaboration-request-notification' | 'notifications' | 'admin';
}

const LeftNavigation: React.FC<LeftNavigationProps> = ({ activePage }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const accountType = (user?.accountType || '').toLowerCase();
  const isPureBuyer = accountType === 'buyer';
  const isPureSupplier = accountType === 'supplier';
  const isHybrid = accountType.includes('buyer') && accountType.includes('supplier');
  const isAdmin = user?.role === 'ROLE_ADMIN';
  const noAccountType = !user?.accountType;

  const isBuyer = isPureBuyer || isHybrid || noAccountType || isAdmin;
  const isSupplier = isPureSupplier || isHybrid || (noAccountType && !isPureBuyer) || isAdmin;

  return (
    <aside className="feed-left-sidebar" style={{ width: '260px' }}>
      <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* User Profile Summary Card */}
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--accent-gradient)', margin: '0 auto 0.75rem auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1.5rem', fontWeight: 'bold' }}>
            {user?.email?.charAt(0).toUpperCase()}
          </div>
          <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-primary)', fontSize: '0.95rem', wordBreak: 'break-all' }}>{user?.email}</h4>
          <span className="badge badge-individual" style={{ textTransform: 'capitalize', fontSize: '0.75rem', padding: '0.15rem 0.5rem' }}>
            {user?.role === 'ROLE_ADMIN' ? 'Admin' : user?.accountType || 'Member'}
          </span>
        </div>

        {/* Sidebar Navigation Options */}
        <div className="glass-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
          <a
            href="/feed"
            className={`sidebar-link ${activePage === 'home' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); navigate('/feed'); }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            Home
          </a>

          <a
            href="/notifications"
            className={`sidebar-link ${activePage === 'notifications' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); navigate('/notifications'); }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            Notifications
          </a>

          <a
            href="/profile"
            className={`sidebar-link ${activePage === 'profile' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); navigate('/profile'); }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            My Profile
          </a>

          <a
            href="/profile?tab=partners"
            className={`sidebar-link ${activePage === 'partners' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); navigate('/profile', { state: { activeTab: 'partners' } }); }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            Business Partners
          </a>

          {isSupplier && (
            <a
              href="/catalogue"
              className={`sidebar-link ${activePage === 'catalogue' ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); navigate('/catalogue'); }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
              Catalogue
            </a>
          )}

          {isSupplier && (
            <a
              href="/request-notification"
              className={`sidebar-link ${activePage === 'request-notification' ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); navigate('/request-notification'); }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              Purchase Requests
            </a>
          )}

          {isSupplier && (
            <a
              href="/collaboration-request-notification"
              className={`sidebar-link ${activePage === 'collaboration-request-notification' ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); navigate('/collaboration-request-notification'); }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              Collaboration Requests
            </a>
          )}

          {isBuyer && (
            <a
              href="/requisition"
              className={`sidebar-link ${activePage === 'requisition' ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); navigate('/requisition'); }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
              Requisition
            </a>
          )}

          {isBuyer && (
            <a
              href="/collaboration-requisition"
              className={`sidebar-link ${activePage === 'collaboration-requisition' ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); navigate('/collaboration-requisition'); }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              Collaboration Requisition
            </a>
          )}

          {user?.role === 'ROLE_ADMIN' && (
            <a
              href="/admin"
              className={`sidebar-link ${activePage === 'admin' ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); navigate('/admin'); }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
              Admin Dashboard
            </a>
          )}
        </div>
      </div>
    </aside>
  );
};

export default LeftNavigation;
