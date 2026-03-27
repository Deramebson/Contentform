import React from 'react';

interface Props { score: number; }

const SEOScoreBar: React.FC<Props> = ({ score }) => {
  const color = score >= 75 ? '#00d1b2' : score >= 50 ? '#ffd166' : '#ff4d6d';
  const label = score >= 75 ? 'Excellent' : score >= 50 ? 'Good' : 'Needs work';

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          SEO Score
        </span>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color }}>{score}/100 · {label}</span>
      </div>
      <div className="seo-bar">
        <div className="seo-bar-track" style={{ flex: 1 }}>
          <div className="seo-bar-fill" style={{ width: `${score}%`, background: color }} />
        </div>
      </div>
    </div>
  );
};

export default SEOScoreBar;
