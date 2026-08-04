import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import ProfileCompletion from './pages/ProfileCompletion';
import AdminDashboard from './pages/AdminDashboard';
import SocialFeed from './pages/SocialFeed';

const AppContent: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="app-container">
      <nav className="navbar">
        <Link to="/" className="navbar-brand">ExceptionPro</Link>
        <div className="navbar-menu">
          {user ? (
            <>
              <Link to="/feed" className="nav-link">Social Feed</Link>
              {user.role === 'ROLE_ADMIN' ? (
                <Link to="/admin" className="nav-link">Admin Dashboard</Link>
              ) : (
                <Link to="/profile" className="nav-link">My Profile</Link>
              )}
              <span className="nav-link" style={{ color: 'var(--text-muted)' }}>({user.email})</span>
              <button className="nav-btn" onClick={logout} style={{ background: 'var(--error)' }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Sign In</Link>
              <Link to="/register" className="nav-btn">Sign Up</Link>
            </>
          )}
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Navigate to={user ? "/feed" : "/login"} replace />} />
        <Route path="/login" element={user ? <Navigate to="/feed" replace /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/feed" replace /> : <Register />} />
        
        <Route path="/feed" element={
          <PrivateRoute>
            <SocialFeed />
          </PrivateRoute>
        } />

        <Route path="/profile" element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        } />
        
        <Route path="/profile-completion" element={
          <PrivateRoute>
            <ProfileCompletion />
          </PrivateRoute>
        } />
        
        <Route path="/admin" element={
          <PrivateRoute requireAdmin={true}>
            <AdminDashboard />
          </PrivateRoute>
        } />
        
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
};

export default App;
