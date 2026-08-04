import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

interface CommentData {
  id: string;
  userId: string;
  userName: string;
  commentText: string;
  dateCreated: string;
}

interface PostData {
  id: string;
  userId: string;
  userName: string;
  profilePicture: string;
  accountType: string;
  postDescription: string;
  attachedMedia: string[];
  dateCreated: string;
  lastUpdated: string;
  visibility: string;
  numLikes: number;
  numComments: number;
  numShares: number;
  numViews: number;
  status: string;
  comments: CommentData[];
  likedByCurrentUser: boolean;
}

const SocialFeed: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [posts, setPosts] = useState<PostData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create post states
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [visibility, setVisibility] = useState('PUBLIC');
  const [publishing, setPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Comments state (map of postId -> expanded boolean, and map of postId -> typing text)
  const [expandedComments, setExpandedComments] = useState<{ [key: string]: boolean }>({});
  const [commentInputs, setCommentInputs] = useState<{ [key: string]: string }>({});

  // Share tooltip/alert notification state
  const [shareNotification, setShareNotification] = useState<string | null>(null);

  const fetchFeed = async () => {
    try {
      const response = await api.get('/api/posts');
      setPosts(response.data);
      setLoading(false);
    } catch (err: any) {
      setError('Failed to load social feed.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...filesArray]);
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() && selectedFiles.length === 0) {
      setError('Please add some text or attach media before publishing.');
      return;
    }

    setPublishing(true);
    setError(null);
    setPublishSuccess(null);

    try {
      // 1. Upload files if any
      const attachedMedia: string[] = [];
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append('file', file);
        const uploadRes = await api.post('/api/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        attachedMedia.push(uploadRes.data.fileUrl);
      }

      // 2. Create post
      await api.post('/api/posts', {
        postDescription: description,
        attachedMedia,
        visibility
      });

      setPublishSuccess('Post published successfully!');
      setDescription('');
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchFeed();
    } catch (err: any) {
      setError('Failed to publish post. Please try again.');
    } finally {
      setPublishing(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await api.post(`/api/posts/${postId}/like`);
      // Update UI state directly for immediate responsive feedback
      setPosts((prevPosts) =>
        prevPosts.map((p) => {
          if (p.id === postId) {
            const liked = !p.likedByCurrentUser;
            return {
              ...p,
              likedByCurrentUser: liked,
              numLikes: liked ? p.numLikes + 1 : Math.max(0, p.numLikes - 1)
            };
          }
          return p;
        })
      );
    } catch (err) {
      console.error('Failed to toggle like', err);
    }
  };

  const handleShare = async (postId: string) => {
    try {
      await api.post(`/api/posts/${postId}/share`);
      const shareUrl = `${window.location.origin}/feed#post-${postId}`;
      navigator.clipboard.writeText(shareUrl);
      
      setShareNotification('Share link copied to clipboard!');
      setTimeout(() => setShareNotification(null), 3000);

      // Increment shares locally
      setPosts((prevPosts) =>
        prevPosts.map((p) => (p.id === postId ? { ...p, numShares: p.numShares + 1 } : p))
      );
    } catch (err) {
      console.error('Failed to record share', err);
    }
  };

  const handleView = async (postId: string) => {
    try {
      await api.post(`/api/posts/${postId}/view`);
      setPosts((prevPosts) =>
        prevPosts.map((p) => (p.id === postId ? { ...p, numViews: p.numViews + 1 } : p))
      );
    } catch (err) {
      console.error('Failed to record view', err);
    }
  };

  const toggleComments = (postId: string) => {
    setExpandedComments((prev) => {
      const willBeOpen = !prev[postId];
      if (willBeOpen) {
        handleView(postId); // Record a view when expanded/interacted
      }
      return { ...prev, [postId]: willBeOpen };
    });
  };

  const handleCommentTextChange = (postId: string, text: string) => {
    setCommentInputs((prev) => ({ ...prev, [postId]: text }));
  };

  const handleAddComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const commentText = commentInputs[postId];
    if (!commentText || !commentText.trim()) return;

    try {
      await api.post(`/api/posts/${postId}/comment`, { commentText });
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      // Reload feed to retrieve updated comments structure
      fetchFeed();
    } catch (err) {
      console.error('Failed to add comment', err);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      await api.delete(`/api/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      console.error('Failed to delete post', err);
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return 'Recent';
    }
  };

  const formatDescription = (text: string) => {
    if (!text) return '';
    const parts = text.split(/(\s+)/);
    return parts.map((part, index) => {
      if (part.startsWith('#')) {
        return <span key={index} className="post-hashtag" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{part}</span>;
      }
      if (part.startsWith('@')) {
        return <span key={index} className="post-mention" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{part}</span>;
      }
      return part;
    });
  };

  const getMediaInfo = (url: string) => {
    const filename = url.substring(url.lastIndexOf('/') + 1);
    const extension = filename.split('.').pop()?.toLowerCase() || '';

    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension)) {
      return { type: 'IMAGE', url, filename };
    }
    if (['mp4', 'webm', 'ogg', 'mov'].includes(extension)) {
      return { type: 'VIDEO', url, filename };
    }
    if (['pdf'].includes(extension)) {
      return { type: 'PDF', url, filename };
    }
    return { type: 'DOC', url, filename };
  };

  return (
    <div className="feed-layout-container">
      {shareNotification && (
        <div className="alert-success" style={{ position: 'fixed', top: '5rem', left: '50%', transform: 'translateX(-50%)', zIndex: 1000, boxShadow: 'var(--shadow-lg)' }}>
          {shareNotification}
        </div>
      )}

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
          <a href="/feed" className="sidebar-link active" onClick={(e) => { e.preventDefault(); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
              <line x1="4" y1="22" x2="4" y2="15"></line>
            </svg>
            Social Feed
          </a>
          <a href="/profile" className="sidebar-link" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>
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

      {/* Center Feed Column */}
      <main className="feed-center-column">
        {/* Post Creator Card */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 className="card-title" style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Create a Post</h3>
          {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
          {publishSuccess && <div className="alert-success" style={{ marginBottom: '1rem' }}>{publishSuccess}</div>}

          <form onSubmit={handlePublish}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <textarea
                className="form-input"
                style={{ minHeight: '100px', resize: 'vertical', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '10px', fontSize: '0.95rem', padding: '0.75rem' }}
                placeholder="What's on your mind? Promo, news, hashtag #sales, or mention @user..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Selected files preview */}
            {selectedFiles.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
                {selectedFiles.map((file, idx) => {
                  const isImg = file.type.startsWith('image/');
                  const isVid = file.type.startsWith('video/');
                  const objectUrl = URL.createObjectURL(file);
                  
                  return (
                    <div key={idx} style={{ position: 'relative', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-primary)', overflow: 'hidden', height: '100px' }}>
                      {isImg ? (
                        <img src={objectUrl} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : isVid ? (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000', color: '#fff', fontSize: '0.75rem' }}>
                          🎥 Video
                        </div>
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', textAlign: 'center', fontSize: '0.7rem' }}>
                          📄 {file.name.substring(0, 15)}...
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeSelectedFile(idx)}
                        style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(239, 68, 68, 0.85)', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        &times;
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {/* Attachment Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="nav-btn"
                  style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, padding: '0.5rem 1rem' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                  Attach Media
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />

                {/* Visibility Selector */}
                <select
                  className="form-input"
                  style={{ width: 'auto', margin: 0, padding: '0.5rem 1.75rem 0.5rem 0.75rem', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '8px', appearance: 'auto', fontSize: '0.9rem' }}
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                >
                  <option value="PUBLIC">🌍 Public</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ margin: 0, padding: '0.5rem 1.5rem' }}
                disabled={publishing}
              >
                {publishing ? 'Publishing...' : 'Publish'}
              </button>
            </div>
          </form>
        </div>

        {/* Feed Listing */}
        {loading ? (
          <div className="glass-card text-center" style={{ padding: '2rem' }}>Loading community feed...</div>
        ) : posts.length === 0 ? (
          <div className="glass-card text-center" style={{ padding: '3rem' }}>
            <h4 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>No posts yet</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Be the first to share an announcement, media, or promotional update!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {posts.map((post) => (
              <div key={post.id} id={`post-${post.id}`} className="glass-card" style={{ padding: '1.5rem' }}>
                
                {/* Post Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    {/* User Profile Avatar */}
                    <img
                      src={post.profilePicture}
                      alt="avatar"
                      style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', background: 'var(--bg-tertiary)', border: '2px solid var(--border-color)' }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>{post.userName}</span>
                        <span className="badge" style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '4px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--accent-primary)', fontWeight: 600 }}>
                          {post.accountType}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        <span>{formatTime(post.dateCreated)}</span>
                        <span>•</span>
                        <span>🌍 Public</span>
                      </div>
                    </div>
                  </div>

                  {/* Delete button for post owner or Admin */}
                  {(post.userId === user?.email || user?.role === 'ROLE_ADMIN' || post.userName.toLowerCase() === user?.email?.toLowerCase() || post.userId === posts.find(p => p.id === post.id)?.userId) && (
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.25rem', transition: 'color 0.2s' }}
                      title="Delete Post"
                      className="delete-post-btn"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle' }}>
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                      </svg>
                    </button>
                  )}
                </div>

                {/* Post Description */}
                {post.postDescription && (
                  <p style={{ fontSize: '0.95rem', lineHeight: '1.5', marginBottom: '1rem', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>
                    {formatDescription(post.postDescription)}
                  </p>
                )}

                {/* Post Media Attachments */}
                {post.attachedMedia && post.attachedMedia.length > 0 && (
                  <div style={{ marginBottom: '1.25rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                    {post.attachedMedia.map((mediaUrl, idx) => {
                      const media = getMediaInfo(mediaUrl);
                      if (media.type === 'IMAGE') {
                        return (
                          <img
                            key={idx}
                            src={mediaUrl}
                            alt="attached media"
                            style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', background: 'var(--bg-tertiary)', display: 'block' }}
                          />
                        );
                      }
                      if (media.type === 'VIDEO') {
                        return (
                          <video
                            key={idx}
                            src={mediaUrl}
                            controls
                            style={{ width: '100%', maxHeight: '420px', background: '#000', display: 'block' }}
                          />
                        );
                      }
                      // PDF or Doc Link
                      return (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-secondary)', borderTop: idx > 0 ? '1px solid var(--border-color)' : 'none' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                              <line x1="16" y1="13" x2="8" y2="13" />
                              <line x1="16" y1="17" x2="8" y2="17" />
                              <polyline points="10 9 9 9 8 9" />
                            </svg>
                            <div>
                              <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{media.filename}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Document Resource</div>
                            </div>
                          </div>
                          <a
                            href={mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="nav-btn"
                            style={{ fontSize: '0.8rem', padding: '0.4rem 1rem', margin: 0 }}
                          >
                            View / Download
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Feed Metrics / Engagement Summary */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <span>👍 {post.numLikes} {post.numLikes === 1 ? 'like' : 'likes'}</span>
                    <span>•</span>
                    <span>💬 {post.numComments} {post.numComments === 1 ? 'comment' : 'comments'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <span>👁️ {post.numViews} {post.numViews === 1 ? 'view' : 'views'}</span>
                    <span>•</span>
                    <span>📤 {post.numShares} {post.numShares === 1 ? 'share' : 'shares'}</span>
                  </div>
                </div>

                {/* Engagement Buttons */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    onClick={() => handleLike(post.id)}
                    style={{ background: 'none', border: 'none', color: post.likedByCurrentUser ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: post.likedByCurrentUser ? 600 : 500, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', transition: 'color 0.2s' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill={post.likedByCurrentUser ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    Like
                  </button>

                  <button
                    onClick={() => toggleComments(post.id)}
                    style={{ background: 'none', border: 'none', color: expandedComments[post.id] ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: 500, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', transition: 'color 0.2s' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    Comment
                  </button>

                  <button
                    onClick={() => handleShare(post.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', transition: 'color 0.2s' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="18" cy="5" r="3"></circle>
                      <circle cx="6" cy="12" r="3"></circle>
                      <circle cx="18" cy="19" r="3"></circle>
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                    </svg>
                    Share
                  </button>
                </div>

                {/* Expanded Comments Drawer */}
                {expandedComments[post.id] && (
                  <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-color)' }}>
                    
                    {/* Comments List */}
                    {post.comments && post.comments.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                        {post.comments.map((comment) => (
                          <div key={comment.id} style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                            {/* Mini initial avatar */}
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-primary)', flexShrink: 0 }}>
                              {comment.userName.charAt(0).toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.2rem' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{comment.userName}</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatTime(comment.dateCreated)}</span>
                              </div>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{comment.commentText}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', textAlign: 'center' }}>No comments yet. Start the conversation!</p>
                    )}

                    {/* Add Comment Form */}
                    <form onSubmit={(e) => handleAddComment(e, post.id)} style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        className="form-input"
                        style={{ margin: 0, background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                        placeholder="Add a comment..."
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => handleCommentTextChange(post.id, e.target.value)}
                      />
                      <button
                        type="submit"
                        className="btn-primary"
                        style={{ margin: 0, fontSize: '0.85rem', padding: '0.5rem 1.25rem', borderRadius: '8px' }}
                      >
                        Comment
                      </button>
                    </form>

                  </div>
                )}

              </div>
            ))}
          </div>
        )}
      </main>

      {/* Right Sidebar */}
      <aside className="feed-sidebar-right">
        {/* Suggested Connections */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 className="card-title" style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Suggested Connections</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="widget-item">
              <div className="widget-info">
                <span className="widget-title">Apex Logistics Services</span>
                <span className="widget-subtitle">Active Supplier • India</span>
              </div>
              <button className="nav-btn" style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', margin: 0 }}>Connect</button>
            </div>
            <div className="widget-item">
              <div className="widget-info">
                <span className="widget-title">Nova Tech Retail</span>
                <span className="widget-subtitle">Verified Buyer • USA</span>
              </div>
              <button className="nav-btn" style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', margin: 0 }}>Connect</button>
            </div>
            <div className="widget-item">
              <div className="widget-info">
                <span className="widget-title">Global Enterprise Corp</span>
                <span className="widget-subtitle">Buyer & Supplier • UAE</span>
              </div>
              <button className="nav-btn" style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', margin: 0 }}>Connect</button>
            </div>
          </div>
        </div>

        {/* Community Stats */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 className="card-title" style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Platform Stats</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Registered Firms:</span>
              <strong style={{ color: 'var(--accent-primary)' }}>1,240</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Active Partnerships:</span>
              <strong style={{ color: 'var(--accent-primary)' }}>3,420</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Global Reach:</span>
              <strong style={{ color: 'var(--accent-primary)' }}>11 Countries</strong>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default SocialFeed;
