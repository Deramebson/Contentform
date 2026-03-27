import React from 'react';

interface Props { message: string; onDismiss?: () => void; }

const ErrorBanner: React.FC<Props> = ({ message, onDismiss }) => (
  <div className="error-banner" role="alert">
    <span>⚠️</span>
    <span>{message}</span>
    {onDismiss && (
      <button className="close-btn" onClick={onDismiss} aria-label="Dismiss error">✕</button>
    )}
  </div>
);

export default ErrorBanner;
