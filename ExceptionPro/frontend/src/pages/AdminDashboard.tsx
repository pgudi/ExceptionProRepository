import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface UserRecord {
  id: string;
  email: string;
  accountType: string;
  role: string;
  firstName?: string;
  lastName?: string;
  dob?: string;
  gender?: string;
  organizationName?: string;
  legalName?: string;
  streetAddress?: string;
  city?: string;
  pincode?: string;
  state?: string;
  country?: string;
}

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal details popup
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/admin/users');
      setUsers(response.data);
      setLoading(false);
    } catch (err: any) {
      setError('Access forbidden or database connection error.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const getAccountBadgeClass = (type: string) => {
    switch (type) {
      case 'Individual': return 'badge badge-individual';
      case 'Buyer': return 'badge badge-buyer';
      case 'Supplier': return 'badge badge-supplier';
      default: return 'badge badge-hybrid';
    }
  };

  if (loading) {
    return <div className="main-content"><div className="glass-card text-center">Loading User Directory...</div></div>;
  }

  return (
    <div className="feed-layout-container">
      {/* Left Sidebar */}
      <aside className="feed-sidebar-left">
        {/* User Card */}
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <div style={{ width: '70px', height: '70px', borderRadius: '50%', background: 'var(--accent-gradient)', margin: '0 auto 1rem auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1.75rem', fontWeight: 'bold' }}>
            {user?.email?.charAt(0).toUpperCase()}
          </div>
          <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-primary)', fontSize: '1rem', wordBreak: 'break-all' }}>{user?.email}</h4>
          <span className="badge badge-individual" style={{ textTransform: 'capitalize', fontSize: '0.75rem', padding: '0.15rem 0.5rem' }}>
            {user?.role === 'ROLE_ADMIN' ? 'Admin' : user?.accountType || 'Member'}
          </span>
        </div>

        {/* Sidebar Navigation */}
        <div className="glass-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <a href="/feed" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/feed'); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            Home
          </a>
          <a href="/profile" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            My Profile
          </a>
          <a href="/profile?tab=partners" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/profile', { state: { activeTab: 'partners' } }); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            Business Partners
          </a>
          {user?.role === 'ROLE_ADMIN' && (
            <a href="/admin" className="sidebar-link active" onClick={(e) => { e.preventDefault(); }}>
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
      </aside>

      {/* Directory Table Column */}
      <div className="feed-center-column" style={{ maxWidth: '1000px' }}>
        <div className="glass-card glass-card-lg" style={{ width: '100%', maxWidth: 'none' }}>
          <h2 className="card-title">Administrative Dashboard</h2>
          <p className="card-subtitle">Overview of all registered platform user profiles</p>

          {error && <div className="alert-error">{error}</div>}

          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Profile Name / Company</th>
                  <th>Email Address</th>
                  <th>Account Type</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.accountType === 'Individual'
                        ? `${u.firstName} ${u.lastName}`
                        : u.organizationName || 'N/A'}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={getAccountBadgeClass(u.accountType)}>
                        {u.accountType || 'Unassigned'}
                      </span>
                    </td>
                    <td>{u.role}</td>
                    <td>
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem' }}
                        onClick={() => setSelectedUser(u)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>No users registered on the platform.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <button className="close-btn" onClick={() => setSelectedUser(null)}>&times;</button>
            <h3 className="card-title" style={{ fontSize: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              User Profile Profile
            </h3>

            <div style={{ marginTop: '1.5rem', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <strong style={{ color: 'var(--text-secondary)' }}>User ID:</strong>
                <p style={{ fontSize: '0.9rem', wordBreak: 'break-all' }}>{selectedUser.id}</p>
              </div>

              <div>
                <strong style={{ color: 'var(--text-secondary)' }}>Email Address:</strong>
                <p>{selectedUser.email}</p>
              </div>

              <div>
                <strong style={{ color: 'var(--text-secondary)' }}>Account Classification:</strong>
                <p>
                  <span className={getAccountBadgeClass(selectedUser.accountType)}>
                    {selectedUser.accountType || 'Unassigned'}
                  </span>
                </p>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', padding: '1rem 0', marginTop: '0.5rem' }}>
                {selectedUser.accountType === 'Individual' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <p><strong>First Name:</strong> {selectedUser.firstName}</p>
                    <p><strong>Last Name:</strong> {selectedUser.lastName}</p>
                    <p><strong>Date of Birth:</strong> {selectedUser.dob}</p>
                    <p><strong>Gender:</strong> {selectedUser.gender}</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <p><strong>Organization Name:</strong> {selectedUser.organizationName}</p>
                    <p><strong>Legal Name:</strong> {selectedUser.legalName}</p>
                    <p><strong>Street Address:</strong> {selectedUser.streetAddress}</p>
                    <p><strong>City / Pincode:</strong> {selectedUser.city} - {selectedUser.pincode}</p>
                    <p><strong>State / Country:</strong> {selectedUser.state}, {selectedUser.country}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
