import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJobStore } from '../store/useJobStore';
import { selectDraft, adaptContent, getDrafts } from '../services/api';
import DraftCard from '../components/DraftCard';
import LoadingOverlay from '../components/LoadingOverlay';
import ErrorBanner from '../components/ErrorBanner';

const DraftSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { 
    jobId, drafts, status, setStatus, 
    selectedDraftId, setSelectedDraftId, setError, error 
  } = useJobStore();

  useEffect(() => {
    if (!jobId) {
      navigate('/');
      return;
    }

    const fetchDrafts = async () => {
      try {
        const { drafts: fetchedDrafts } = await getDrafts(jobId);
        if (fetchedDrafts?.length > 0) {
          useJobStore.setState({ drafts: fetchedDrafts });
        }
      } catch (err: any) {
        setError('Failed to load drafts. Please refresh.');
      }
    };

    fetchDrafts();
  }, [jobId, navigate, setError]);

  const handleSelect = async (draftId: string) => {
    if (!jobId) return;
    
    setSelectedDraftId(draftId);
    setError(null);
    setStatus('draft_selected');

    try {
      await selectDraft(jobId, draftId);
      setStatus('adapting');
      await adaptContent(jobId);
      setStatus('ready_to_publish');
      navigate('/adapt');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Adaptation failed. Please try again.');
      setStatus('failed');
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <LoadingOverlay 
        isVisible={status === 'adapting' || status === 'draft_selected'} 
        message="Synthesizing Ecosystem..."
        sub="Generating LinkedIn posts, X threads, and Email newsletters."
      />

      <div className="animate-slide-up">
        <header className="page-header animate-slide-up">
          <h1 className="gradient-text">Choose Direction</h1>
          <p style={{ maxWidth: '600px', margin: '0 auto' }}>
            We've engineered 3 distinct strategic angles. Select the high-performing narrative that resonates with your mission.
          </p>
        </header>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

        <div className="draft-grid" style={{ marginTop: 40 }}>
          {drafts && drafts.length > 0 ? (
            drafts.map((draft, idx) => (
              <div key={draft.id} className={`delay-${idx + 1} animate-slide-up`}>
                <DraftCard
                  draft={draft}
                  selected={selectedDraftId === draft.id}
                  onSelect={() => handleSelect(draft.id)}
                />
              </div>
            ))
          ) : (
            <div className="card glow animate-slide-up" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '80px 48px' }}>
              <div className="spinner" style={{ margin: '0 auto 24px' }}></div>
              <p style={{ fontSize: '1.2rem', fontWeight: 600 }}>The AI is currently crafting your drafts...</p>
              <p style={{ marginTop: 12 }}>This usually takes about 45 seconds. Feel free to wait here.</p>
              <button 
                className="btn btn-secondary" 
                style={{ marginTop: 32 }}
                onClick={() => window.location.reload()}
              >
                Check Progress
              </button>
            </div>
          )}
        </div>

        <div style={{ marginTop: 64, textAlign: 'center' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/')}
          >
            ← Modify Input
          </button>
        </div>
      </div>
    </div>
  );
};

export default DraftSelectionPage;
