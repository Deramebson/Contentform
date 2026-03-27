import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJobStore } from '../store/useJobStore';
import { getAdaptations } from '../services/api';
import ErrorBanner from '../components/ErrorBanner';
import LoadingOverlay from '../components/LoadingOverlay';

const AdaptationReviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { jobId, platformContent, setPlatformContent, setError, error } = useJobStore();
  const [activePlatform, setActivePlatform] = useState<'linkedin' | 'x' | 'email'>('linkedin');
  
  const [editedLinkedIn, setEditedLinkedIn] = useState('');
  const [editedX, setEditedX] = useState('');
  const [editedEmail, setEditedEmail] = useState('');

  useEffect(() => {
    if (!jobId) {
      navigate('/');
      return;
    }

    if (!platformContent) {
      const fetchAdaptations = async () => {
        try {
          const { adaptations } = await getAdaptations(jobId);
          if (adaptations && Object.keys(adaptations).length > 0) {
            setPlatformContent(adaptations);
          }
        } catch (err: any) {
          setError('Failed to load adaptations. Please refresh.');
        }
      };
      fetchAdaptations();
      return;
    }

    setEditedLinkedIn(platformContent.linkedin.post);
    setEditedX(platformContent.x.tweet + (platformContent.x.thread?.length ? '\n\n' + platformContent.x.thread.join('\n\n') : ''));
    setEditedEmail(platformContent.email.body);
  }, [jobId, platformContent, navigate, setPlatformContent, setError]);

  const handleContinue = () => {
    if (!platformContent) return;
    
    setPlatformContent({
      ...platformContent,
      linkedin: { ...platformContent.linkedin, post: editedLinkedIn },
      x: { ...platformContent.x, tweet: editedX.split('\n\n')[0], thread: editedX.split('\n\n').slice(1) },
      email: { ...platformContent.email, body: editedEmail }
    });
    
    navigate('/publish');
  };

  if (!platformContent) {
    return (
      <div className="page-container">
        <LoadingOverlay isVisible={true} message="Synthesizing Ecosystem..." />
        <div className="animate-slide-up" style={{ textAlign: 'center', marginTop: 120 }}>
          <div className="spinner" style={{ margin: '0 auto 32px' }}></div>
          <h2 className="gradient-text">Engineering Your Presence</h2>
          <p style={{ fontSize: '1.25rem' }}>The AI is currently adapting your narrative for LinkedIn, X, and Email...</p>
          <button 
            className="btn btn-secondary" 
            style={{ marginTop: 40 }}
            onClick={() => window.location.reload()}
          >
            Check Readiness
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade-in">
      <div className="animate-slide-up">
        <header className="page-header animate-slide-up">
          <h1 className="gradient-text">Refine & Adapt</h1>
          <p style={{ maxWidth: '600px', margin: '0 auto' }}>
            Your strategic content has been adapted for each platform. Review and polish the narratives before the final launch.
          </p>
        </header>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

        <div className="card glow animate-slide-up delay-1" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '32px', background: 'hsla(var(--text-main) / 0.03)', borderBottom: '1px solid hsla(var(--text-main) / 0.08)' }}>
            <div className="tab-group" style={{ maxWidth: '600px', margin: '0 auto' }}>
              <button 
                className={`tab-btn ${activePlatform === 'linkedin' ? 'active' : ''}`}
                onClick={() => setActivePlatform('linkedin')}
              >
                💼 LinkedIn
              </button>
              <button 
                className={`tab-btn ${activePlatform === 'x' ? 'active' : ''}`}
                onClick={() => setActivePlatform('x')}
              >
                𝕏 Platform
              </button>
              <button 
                className={`tab-btn ${activePlatform === 'email' ? 'active' : ''}`}
                onClick={() => setActivePlatform('email')}
              >
                📧 Newsletter
              </button>
            </div>
          </div>

          <div style={{ padding: '48px' }}>
            {activePlatform === 'linkedin' && (
              <div className="animate-slide-up">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                  <label className="form-label">LinkedIn Narrative (PAS Framework)</label>
                  <span className="badge badge-primary">🎨 Image: {platformContent.linkedin.image_suggestion}</span>
                </div>
                <textarea 
                  className="textarea"
                  value={editedLinkedIn}
                  onChange={(e) => setEditedLinkedIn(e.target.value)}
                  style={{ minHeight: '400px', fontSize: '1.05rem', lineHeight: '1.8' }}
                />
              </div>
            )}

            {activePlatform === 'x' && (
              <div className="animate-slide-up">
                <label className="form-label">X Thread / Post Sequence</label>
                <textarea 
                  className="textarea"
                  value={editedX}
                  onChange={(e) => setEditedX(e.target.value)}
                  style={{ minHeight: '400px', fontSize: '1.05rem', lineHeight: '1.8' }}
                />
                <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 12, padding: '16px', background: 'hsla(var(--accent) / 0.05)', borderRadius: '12px' }}>
                  <span style={{ fontSize: '1.5rem' }}>💡</span>
                  <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-main))' }}>
                    <strong>Pro Tip:</strong> Use double line breaks to separate individual nodes in your thread.
                  </p>
                </div>
              </div>
            )}

            {activePlatform === 'email' && (
              <div className="animate-slide-up">
                <div style={{ marginBottom: 32 }}>
                  <label className="form-label">Subject Line</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={platformContent.email.subject}
                    readOnly 
                    style={{ opacity: 0.8, cursor: 'default', background: 'hsla(var(--text-main) / 0.02)' }}
                  />
                </div>
                <label className="form-label">Email Body Content</label>
                <textarea 
                  className="textarea"
                  value={editedEmail}
                  onChange={(e) => setEditedEmail(e.target.value)}
                  style={{ minHeight: '450px', fontSize: '1.05rem', lineHeight: '1.8' }}
                />
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 64, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/select')}
          >
            ← Change Draft
          </button>
          <button 
            className="btn btn-primary btn-lg"
            onClick={handleContinue}
            style={{ paddingLeft: 48, paddingRight: 48 }}
          >
            Authorize Publishing →
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdaptationReviewPage;
