import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const countries = [
  'India', 'United States', 'United Kingdom', 'Canada', 'Australia', 
  'Germany', 'France', 'Japan', 'China', 'Singapore', 'United Arab Emirates'
];

interface ProfileData {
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

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Edit form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');

  const [organizationName, setOrganizationName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');

  // Password Manager states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/api/users/me');
      const data = response.data;
      setProfile(data);
      initializeForm(data);
      setLoading(false);
    } catch (err: any) {
      setError('Failed to fetch user profile details.');
      setLoading(false);
    }
  };

  const initializeForm = (data: ProfileData) => {
    if (data.accountType === 'Individual') {
      setFirstName(data.firstName || '');
      setLastName(data.lastName || '');
      setDob(data.dob || '');
      setGender(data.gender || 'Male');
    } else {
      setOrganizationName(data.organizationName || '');
      setLegalName(data.legalName || '');
      setStreetAddress(data.streetAddress || '');
      setCity(data.city || '');
      setPincode(data.pincode || '');
      setState(data.state || '');
      setCountry(data.country || 'India');
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleEditToggle = () => {
    if (isEditing && profile) {
      initializeForm(profile); // rollback values on cancel
    }
    setIsEditing(!isEditing);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const payload: any = {};

    if (profile?.accountType === 'Individual') {
      if (!firstName || !lastName || !dob || !gender) {
        setError('Please fill in all personal details.');
        return;
      }
      payload.firstName = firstName;
      payload.lastName = lastName;
      payload.dob = dob;
      payload.gender = gender;
    } else {
      if (!organizationName || !legalName || !streetAddress || !city || !pincode || !state || !country) {
        setError('Please fill in all organization details.');
        return;
      }
      payload.organizationName = organizationName;
      payload.legalName = legalName;
      payload.streetAddress = streetAddress;
      payload.city = city;
      payload.pincode = pincode;
      payload.state = state;
      payload.country = country;
    }

    try {
      await api.put('/api/users/me', payload);
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      fetchProfile();
    } catch (err: any) {
      setError('Failed to update user profile. Check fields validations.');
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill in all password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    try {
      await api.put('/api/users/change-password', {
        currentPassword,
        newPassword
      });
      setPasswordSuccess('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to update password. Check current password.';
      setPasswordError(errMsg);
    }
  };

  if (loading) {
    return <div className="main-content"><div className="glass-card text-center">Loading Profile...</div></div>;
  }

  if (!profile) {
    return <div className="main-content"><div className="glass-card text-center alert-error">{error || 'Profile not loaded.'}</div></div>;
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
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
              <line x1="4" y1="22" x2="4" y2="15"></line>
            </svg>
            Social Feed
          </a>
          <a href="/profile" className="sidebar-link active" onClick={(e) => { e.preventDefault(); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            My Profile
          </a>
          {user?.role === 'ROLE_ADMIN' && (
            <a href="/admin" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/admin'); }}>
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

      {/* Profile Details Column */}
      <div className="feed-center-column" style={{ maxWidth: '800px' }}>
        <div className="glass-card glass-card-lg" style={{ width: '100%', maxWidth: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h2 className="card-title">My Profile</h2>
              <p className="card-subtitle">Manage your account information and preferences</p>
            </div>
            <button type="button" className="nav-btn" onClick={handleEditToggle}>
              {isEditing ? 'Cancel Edit' : 'Edit Profile'}
            </button>
          </div>

          {error && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}

          <form onSubmit={handleSave}>
            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">Email Address</label>
                <input type="text" className="form-input" value={profile.email} disabled style={{ opacity: 0.6 }} />
              </div>

              <div className="form-group half-width">
                <label className="form-label">Account Classification</label>
                <input type="text" className="form-input" value={profile.accountType} disabled style={{ opacity: 0.6 }} />
              </div>
            </div>

            <div className="separator" style={{ margin: '1rem 0 1.5rem 0' }}>Profile Details</div>

            {/* Individual view/edit logic */}
            {profile.accountType === 'Individual' && (
              <div>
                <div className="form-row">
                  <div className="form-group half-width">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="form-group half-width">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group half-width">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="form-group half-width">
                    <label className="form-label">Gender</label>
                    <select
                      className="form-input"
                      style={{ appearance: isEditing ? 'auto' : 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      disabled={!isEditing}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Corporate view/edit logic */}
            {profile.accountType !== 'Individual' && (
              <div>
                <div className="form-row">
                  <div className="form-group half-width">
                    <label className="form-label">Organization Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="form-group half-width">
                    <label className="form-label">Legal Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Street Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    disabled={!isEditing}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group half-width">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-input"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="form-group half-width">
                    <label className="form-label">Pincode</label>
                    <input
                      type="text"
                      className="form-input"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group half-width">
                    <label className="form-label">State</label>
                    <input
                      type="text"
                      className="form-input"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="form-group half-width">
                    <label className="form-label">Country</label>
                    <select
                      className="form-input"
                      style={{ appearance: isEditing ? 'auto' : 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      disabled={!isEditing}
                    >
                      {countries.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {isEditing && (
              <button type="submit" className="btn-primary" style={{ marginTop: '2rem' }}>Save Changes</button>
            )}
          </form>

          <div className="separator" style={{ margin: '2.5rem 0 1.5rem 0' }}>Password Manager</div>

          {passwordError && <div className="alert-error">{passwordError}</div>}
          {passwordSuccess && <div className="alert-success">{passwordSuccess}</div>}

          <form onSubmit={handlePasswordUpdate}>
            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">Current Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="form-group half-width"></div>
            </div>
            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="form-group half-width">
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }}>
              Update Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
