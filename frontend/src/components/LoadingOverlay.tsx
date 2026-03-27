import React from 'react';

interface Props { isVisible: boolean; message?: string; sub?: string; }

const LoadingOverlay: React.FC<Props> = ({ isVisible, message = 'Processing…', sub }) => {
  if (!isVisible) return null;
  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <div className="spinner" />
      <div className="loading-message">{message}</div>
      {sub && <div className="loading-sub">{sub}</div>}
    </div>
  );
};

export default LoadingOverlay;
