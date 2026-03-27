import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJobStore } from '../store/useJobStore';
import { createJob, extractUrl, generateDrafts } from '../services/api';
import LoadingOverlay from '../components/LoadingOverlay';
import ErrorBanner from '../components/ErrorBanner';

const InputPage: React.FC = () => {
  const navigate = useNavigate();
  const { setJobId, setStatus, setInputType, setError, error, status } = useJobStore();
  const [activeTab, setActiveTab] = useState<'idea' | 'url'>('idea');
  const [inputText, setInputText] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim().length < 10) {
      setError('Please provide a more detailed topic (at least 10 characters).');
      return;
    }

    setError(null);
    setStatus('pending');

    try {
      const job = await createJob(activeTab, inputText);
      setJobId(job.jobId);
      setInputType(activeTab);

      if (activeTab === 'url') {
        setStatus('extracting_url');
        await extractUrl(job.jobId, inputText);
      }

      setStatus('generating_drafts');
      await generateDrafts(job.jobId);
      
      setStatus('drafts_ready');
      navigate('/select');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
      setStatus('failed');
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <LoadingOverlay 
        isVisible={['pending', 'extracting_url', 'generating_drafts'].includes(status)} 
        message={
          status === 'extracting_url' ? 'Deep Scraping & Analyzing...' :
          status === 'generating_drafts' ? 'Writing 3 Strategic Drafts...' :
          'Initializing...'
        }
        sub="Crafting SEO-optimized content takes about 45 seconds"
      />

      <div className="animate-slide-up">
        <header className="page-header animate-slide-up">
          <h1 className="gradient-text">Content Engine</h1>
          <p style={{ maxWidth: '600px', margin: '0 auto' }}>
            Transform any idea or URL into a complete, high-authority content ecosystem in seconds. 
            <span className="accent-text" style={{ display: 'block', marginTop: 12, fontWeight: 700, fontSize: '0.9rem' }}>POWERED BY ADVANCED NEURAL SYNTHESIS</span>
          </p>
        </header>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

        <div className="card glow animate-slide-up delay-1" style={{ maxWidth: '640px', margin: '0 auto' }}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Input Source</label>
              <div className="tab-group">
                <button 
                  type="button"
                  className={`tab-btn ${activeTab === 'idea' ? 'active' : ''}`}
                  onClick={() => setActiveTab('idea')}
                >
                  💡 Concept
                </button>
                <button 
                  type="button"
                  className={`tab-btn ${activeTab === 'url' ? 'active' : ''}`}
                  onClick={() => setActiveTab('url')}
                >
                  🔗 Reference URL
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                {activeTab === 'idea' ? 'Brief Description' : 'Resource Link'}
              </label>
              {activeTab === 'idea' ? (
                <textarea 
                  className="textarea"
                  placeholder="e.g. A technical deep-dive into the benefits of edge computing for IoT latency..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  required
                />
              ) : (
                <input 
                  type="url"
                  className="input"
                  placeholder="https://techcrunch.com/article-to-repurpose"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  required
                />
              )}
            </div>

            <div style={{ marginTop: 40 }}>
              <button 
                type="submit" 
                className="btn btn-primary btn-lg btn-block"
                disabled={status === 'pending' || !inputText}
              >
                Assemble Content
              </button>
            </div>
          </form>
        </div>

        <div className="animate-slide-up delay-2" style={{ marginTop: 80, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 40, textAlign: 'center' }}>
          <div className="info-item" style={{ padding: '24px', borderRadius: 'var(--radius-md)', background: 'hsla(var(--text-main) / 0.03)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>🎯</div>
            <h4 style={{ marginBottom: 12, fontSize: '1.2rem' }}>Strategic Angles</h4>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>Tactical, Opinion, and Data-driven versions for maximum reach.</p>
          </div>
          <div className="info-item" style={{ padding: '24px', borderRadius: 'var(--radius-md)', background: 'hsla(var(--text-main) / 0.03)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>⚡</div>
            <h4 style={{ marginBottom: 12, fontSize: '1.2rem' }}>SEO Optimized</h4>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>Baked-in keyword strategy, meta tags, and structured data.</p>
          </div>
          <div className="info-item" style={{ padding: '24px', borderRadius: 'var(--radius-md)', background: 'hsla(var(--text-main) / 0.03)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>🚀</div>
            <h4 style={{ marginBottom: 12, fontSize: '1.2rem' }}>Ready for Scale</h4>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>Adapted for LinkedIn, X, and Email with a single click.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InputPage;
