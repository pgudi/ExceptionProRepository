import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface CatalogueItem {
  id: string;
  productName: string;
  productType: string;
  price: number;
  description: string;
  imageUrl: string | null;
  userId: string;
  createdAt: string;
}

const Catalogue: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect if not Supplier or Buyer and Supplier
  if (user && (!user.accountType || !user.accountType.toLowerCase().includes('supplier'))) {
    return <Navigate to="/feed" replace />;
  }

  // Catalogue List State
  const [catalogues, setCatalogues] = useState<CatalogueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [productType, setProductType] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);

  // Fetch all catalogues for this user
  const fetchCatalogues = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/catalogue');
      setCatalogues(response.data || []);
    } catch (err: any) {
      console.error('Error fetching catalogues:', err);
      setError(err.response?.data?.message || 'Failed to fetch catalogues');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalogues();
  }, []);

  // Handle Image Upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('file', file);

    setImageUploading(true);
    setError(null);
    try {
      const response = await api.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setImageUrl(response.data.fileUrl);
    } catch (err: any) {
      console.error('Error uploading file:', err);
      setError(err.response?.data?.message || 'Failed to upload image');
    } finally {
      setImageUploading(false);
    }
  };

  // Clear Form State
  const resetForm = () => {
    setEditingId(null);
    setProductName('');
    setProductType('');
    setPrice('');
    setDescription('');
    setImageUrl(null);
    setError(null);
  };

  // Create or Update Catalogue
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid price greater than 0');
      return;
    }

    const payload = {
      productName,
      productType,
      price: priceNum,
      description,
      imageUrl,
    };

    try {
      if (editingId) {
        // Edit mode
        await api.put(`/api/catalogue/${editingId}`, payload);
        setSuccess('Product updated successfully!');
      } else {
        // Create mode
        await api.post('/api/catalogue', payload);
        setSuccess('Product added to catalogue successfully!');
      }
      resetForm();
      fetchCatalogues();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error saving catalogue:', err);
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  // Delete Catalogue Item
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    setError(null);
    setSuccess(null);
    try {
      await api.delete(`/api/catalogue/${id}`);
      setSuccess('Product deleted successfully!');
      fetchCatalogues();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error deleting catalogue:', err);
      setError(err.response?.data?.message || 'Failed to delete product');
    }
  };

  // Populate form for editing
  const handleStartEdit = (item: CatalogueItem) => {
    setEditingId(item.id);
    setProductName(item.productName);
    setProductType(item.productType);
    setPrice(item.price.toString());
    setDescription(item.description);
    setImageUrl(item.imageUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getMediaUrl = (url: string) => {
    if (!url) return '';
    const normalizedUrl = url.replace(/\\/g, '/');
    if (normalizedUrl.startsWith('/uploads/') || normalizedUrl.startsWith('uploads/')) {
      const cleanUrl = normalizedUrl.startsWith('/') ? normalizedUrl : '/' + normalizedUrl;
      const baseUrl = api.defaults.baseURL || 'http://localhost:9090';
      return `${baseUrl}${cleanUrl}`;
    }
    return normalizedUrl;
  };

  return (
    <div className="main-content" style={{ display: 'flex', justifyContent: 'center', width: '100%', minHeight: 'calc(100vh - 75px)', padding: '2rem' }}>
      <div style={{ display: 'flex', width: '100%', maxWidth: '1200px', gap: '2rem', flexWrap: 'wrap' }}>
        
        {/* Left Sidebar Navigation */}
        <aside style={{ flex: '1 1 240px', maxWidth: '300px' }}>
          <div className="glass-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%', minWidth: '220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '45px', height: '45px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold', fontSize: '1.2rem' }}>
                {user?.email?.charAt(0).toUpperCase()}
              </div>
              <div style={{ overflow: 'hidden' }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user?.email}</h4>
                <span className="badge badge-supplier" style={{ marginTop: '0.25rem' }}>{user?.accountType}</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <div className="glass-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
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
              <a href="/catalogue" className="sidebar-link active" onClick={(e) => { e.preventDefault(); }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
                Catalogue
              </a>
              {user?.accountType && (user.accountType === 'Buyer' || user.accountType === 'Buyer and Supplier') && (
                <a href="/requisition" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/requisition'); }}>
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
              {user?.accountType && (user.accountType === 'Supplier' || user.accountType === 'Buyer and Supplier') && (
                <a href="/request-notification" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/request-notification'); }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                  </svg>
                  Request Notification
                </a>
              )}
            </div>
          </div>
        </aside>

        {/* Center/Main Catalog Content */}
        <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* SECTION: CREATE CATALOGUE */}
          <div className="glass-card glass-card-lg" style={{ width: '100%', maxWidth: 'none', padding: '2rem' }}>
            <h2 className="card-title" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
              {editingId ? 'Edit Catalogue' : 'Create Catalogue'}
            </h2>
            <p className="card-subtitle" style={{ marginBottom: '1.5rem' }}>
              {editingId ? 'Modify details of your existing product' : 'Add a new product to your public catalogues'}
            </p>

            {error && <div className="alert-error" style={{ marginBottom: '1.25rem' }}>{error}</div>}
            {success && <div className="alert-success" style={{ marginBottom: '1.25rem' }}>{success}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group half-width">
                  <label className="form-label">Product Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enter product name"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group half-width">
                  <label className="form-label">Product Type *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enter product type (e.g. Hardware, Service)"
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group half-width">
                  <label className="form-label">Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    placeholder="Enter product price"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group half-width">
                  <label className="form-label">Upload Product Image (optional)</label>
                  <input
                    type="file"
                    className="form-input"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                  {imageUploading && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Uploading image...</span>}
                </div>
              </div>

              <div className="form-group" style={{ width: '100%' }}>
                <label className="form-label">Description *</label>
                <textarea
                  className="form-input"
                  style={{ minHeight: '100px', resize: 'vertical' }}
                  placeholder="Describe your product details, specifications, etc..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              {imageUrl && (
                <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label className="form-label">Image Preview</label>
                  <img
                    src={getMediaUrl(imageUrl)}
                    alt="Preview"
                    style={{ maxWidth: '120px', maxHeight: '120px', borderRadius: '8px', border: '1px solid var(--border-color)', objectFit: 'cover' }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="submit" className="nav-btn" style={{ width: 'auto', padding: '0.65rem 1.5rem', background: 'var(--accent-gradient)' }}>
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn-secondary" style={{ width: 'auto', padding: '0.65rem 1.5rem', margin: 0 }} onClick={resetForm}>
                  Cancel
                </button>
              </div>
            </form>
          </div>

          {/* SECTION: LIST CATALOGUES */}
          <div className="glass-card glass-card-lg" style={{ width: '100%', maxWidth: 'none', padding: '2rem' }}>
            <h2 className="card-title" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
              List Catalogues
            </h2>
            <p className="card-subtitle" style={{ marginBottom: '1.5rem' }}>
              All products currently available in your business portfolio
            </p>

            {loading ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading catalog items...</p>
            ) : catalogues.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>No products found in your catalogue. Add some products using the form above.</p>
            ) : (
              <div 
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', 
                  gap: '1rem',
                  marginTop: '1rem'
                }}
              >
                {catalogues.map((item) => (
                  <div 
                    key={item.id} 
                    className="glass-card" 
                    style={{ 
                      padding: '0.75rem', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between', 
                      border: '1px solid var(--border-color)',
                      margin: 0,
                      maxWidth: 'none',
                      borderRadius: '12px'
                    }}
                  >
                    {/* Top image */}
                    <div style={{ width: '100%', height: '110px', borderRadius: '8px', overflow: 'hidden', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
                      {item.imageUrl ? (
                        <img 
                          src={getMediaUrl(item.imageUrl)} 
                          alt={item.productName} 
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                        />
                      ) : (
                        <div style={{ color: 'var(--text-muted)', fontSize: '2.5rem' }}>📦</div>
                      )}
                    </div>

                    {/* Details */}
                    <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem', overflow: 'hidden' }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }} title={item.productName}>
                        {item.productName}
                      </h4>
                      <span className="badge badge-hybrid" style={{ fontSize: '0.65rem', alignSelf: 'flex-start', padding: '0.15rem 0.4rem' }}>
                        {item.productType}
                      </span>
                      <p style={{ margin: 0, fontSize: '1rem', fontWeight: 'bold', color: 'var(--accent-primary)' }}>
                        ${item.price.toFixed(2)}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '48px', lineHeight: '16px' }} title={item.description}>
                        {item.description}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                      <button 
                        type="button" 
                        className="nav-btn" 
                        style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.75rem', margin: 0, borderRadius: '6px' }}
                        onClick={() => handleStartEdit(item)}
                      >
                        Edit
                      </button>
                      <button 
                        type="button" 
                        className="btn-secondary" 
                        style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.75rem', margin: 0, color: 'var(--error)', borderColor: 'var(--border-color)', borderRadius: '6px' }}
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Catalogue;
