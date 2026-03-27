import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJobStore } from '../store/useJobStore';
import { publishNow, schedulePublish } from '../services/api';
import LoadingOverlay from '../components/LoadingOverlay';
import ErrorBanner from '../components/ErrorBanner';

const FinalPublishPage: React.FC = () => {
  const navigate = useNavigate();
  const { jobId, setStatus, setStatus: setJobStatus, reset, setError, error, status } = useJobStore();
  
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['linkedin', 'x', 'email']);
  const [publishMode, setPublishMode] = useState<'immediate' | 'schedule'>('immediate');
  const [scheduleTime, setScheduleTime] = useState('');
  
  useEffect(() => {
    if (!jobId) navigate('/');
  }, [jobId, navigate]);

  const handleTogglePlatform = (p: string) => {
    setSelectedPlatforms(prev => 
      prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
    );
  };

  const handleFinalSubmit = async () => {
    if (!jobId || selectedPlatforms.length === 0) return;
    
    if (publishMode === 'schedule' && !scheduleTime) {
      setError('Please select a schedule time.');
      return;
    }

    setJobStatus('pending');
    setError(null);

    try {
      if (publishMode === 'immediate') {
        setStatus('published');
        await publishNow(jobId, selectedPlatforms);
      } else {
        setStatus('scheduled');
        await schedulePublish(jobId, selectedPlatforms, new Date(scheduleTime).toISOString());
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Publishing failed. Please check your n8n connections.');
      setJobStatus('failed');
    }
  };

  if (status === 'published' || status === 'scheduled') {
    return (
      <div className="page-container animate-fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
        <div className="card glow success-card" style={{ maxWidth: '600px', width: '100%', textAlign: 'center', padding: '80px 48px' }}>
          <div className="success-icon" style={{ fontSize: '6rem', marginBottom: 32 }}>✨</div>
          <h1 className="gradient-text" style={{ fontSize: '3.5rem', marginBottom: 20 }}>Mission Live</h1>
          <p style={{ fontSize: '1.3rem', color: 'hsl(var(--text-muted))', marginBottom: 48, lineHeight: 1.6 }}>
            Your ecosystem has been {status === 'published' ? 'distributed' : 'queued'} across all selected channels. The synchronization is complete.
          </p>
          <div style={{ padding: '2px', background: 'linear-gradient(90deg, transparent, hsla(var(--text-main) / 0.1), transparent)', margin: '40px 0' }} />
          <button className="btn btn-primary btn-lg btn-block" onClick={() => { reset(); navigate('/'); }}>
            Start New Campaign
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade-in">
      <div className="animate-slide-up">
        <LoadingOverlay isVisible={status === 'pending'} message="Syncing with Distribution Nodes..." />

        <header className="page-header animate-slide-up">
          <h1 className="gradient-text">Launch Station</h1>
          <p style={{ maxWidth: '600px', margin: '0 auto' }}>
            Choose your distribution channels and set your synchronization strategy.
          </p>
        </header>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

        <div className="card glow animate-slide-up delay-1" style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div style={{ marginBottom: 48 }}>
            <label className="form-label" style={{ marginBottom: 24, fontSize: '0.9rem' }}>1. Active Distribution Channels</label>
            <div className="platform-grid">
              {['linkedin', 'x', 'email'].map((p, idx) => (
                <div 
                  key={p} 
                  className={`platform-card ${selectedPlatforms.includes(p) ? 'active' : ''} delay-${idx + 1} animate-slide-up`}
                  onClick={() => handleTogglePlatform(p)}
                  style={{
                    padding: '32px 24px',
                    borderRadius: '20px',
                    border: '1.5px solid hsla(var(--text-main) / 0.1)',
                    background: selectedPlatforms.includes(p) ? 'hsla(var(--primary) / 0.08)' : 'hsla(var(--text-main) / 0.03)',
                    cursor: 'pointer',
                    transition: 'all 0.4s var(--ease)',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '3rem', marginBottom: 20 }}>
                    {p === 'linkedin' ? '💼' : p === 'x' ? '𝕏' : '📧'}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.2rem', marginBottom: 6 }}>
                    {p === 'linkedin' ? 'LinkedIn' : p === 'x' ? 'X / Twitter' : 'Newsletter'}
                  </div>
                  <div className={`badge ${selectedPlatforms.includes(p) ? 'badge-primary' : ''}`} style={{ opacity: selectedPlatforms.includes(p) ? 1 : 0.4 }}>
                    {selectedPlatforms.includes(p) ? 'READY TO SYNC' : 'EXCLUDED'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 48 }}>
            <label className="form-label" style={{ marginBottom: 24, fontSize: '0.9rem' }}>2. Synchronization Strategy</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <div 
                className={`publish-option ${publishMode === 'immediate' ? 'selected' : ''}`}
                onClick={() => setPublishMode('immediate')}
                style={{
                  padding: '32px',
                  borderRadius: '20px',
                  border: '1.5px solid hsla(var(--text-main) / 0.1)',
                  background: publishMode === 'immediate' ? 'hsla(var(--primary) / 0.08)' : 'hsla(var(--text-main) / 0.03)',
                  cursor: 'pointer',
                  transition: 'all 0.4s var(--ease)',
                  borderColor: publishMode === 'immediate' ? 'hsl(var(--primary))' : 'hsla(var(--text-main) / 0.1)'
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>⚡</div>
                <div style={{ fontWeight: 800, fontSize: '1.2rem', marginBottom: 8 }}>Immediate Sync</div>
                <div style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))', lineHeight: 1.5 }}>Push to all active nodes instantly and trigger global notifications.</div>
              </div>
              <div 
                className={`publish-option ${publishMode === 'schedule' ? 'selected' : ''}`}
                onClick={() => setPublishMode('schedule')}
                style={{
                  padding: '32px',
                  borderRadius: '20px',
                  border: '1.5px solid hsla(var(--text-main) / 0.1)',
                  background: publishMode === 'schedule' ? 'hsla(var(--primary) / 0.08)' : 'hsla(var(--text-main) / 0.03)',
                  cursor: 'pointer',
                  transition: 'all 0.4s var(--ease)',
                  borderColor: publishMode === 'schedule' ? 'hsl(var(--primary))' : 'hsla(var(--text-main) / 0.1)'
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>📅</div>
                <div style={{ fontWeight: 800, fontSize: '1.2rem', marginBottom: 8 }}>Scheduled Drop</div>
                <div style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))', lineHeight: 1.5 }}>Coordinate a specific launch time for maximum impact across timezones.</div>
              </div>
            </div>
          </div>

          {publishMode === 'schedule' && (
            <div className="form-group animate-slide-up" style={{ marginTop: 24, padding: '32px', background: 'hsla(var(--text-main) / 0.03)', borderRadius: '24px', border: '1px solid hsla(var(--text-main) / 0.05)' }}>
              <label className="form-label" style={{ color: 'hsl(var(--text-main))' }}>Global Synchronized Time (UTC)</label>
              <input 
                type="datetime-local" 
                className="input"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                style={{ background: '#000', border: '1px solid hsla(var(--text-main) / 0.2)' }}
              />
            </div>
          )}

          <div style={{ marginTop: 64 }}>
            <button 
              className="btn btn-primary btn-lg btn-block" 
              onClick={handleFinalSubmit}
              disabled={selectedPlatforms.length === 0 || (publishMode === 'schedule' && !scheduleTime)}
              style={{ padding: '28px', borderRadius: '24px' }}
            >
              <span style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                {publishMode === 'immediate' ? '🚀 AUTHORIZE GLOBAL LAUNCH' : '🕒 CONFIRM SCHEDULED SYNC'}
              </span>
            </button>
          </div>
        </div>
        
        <div style={{ marginTop: 48, textAlign: 'center' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/adapt')}>
            ← Return to Content Review
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinalPublishPage;
