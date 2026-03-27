import React from 'react';
import { Draft } from '../services/api';

// Mapping of angle strings to display data. Must exactly match the angle values from the database.
const ANGLE_LABELS: Record<string, { label: string; emoji: string; color: string }> = {
  tactical: { label: 'Tactical', emoji: '🎯', color: 'hsl(var(--primary))' },
  opinion: { label: 'Opinion', emoji: '💡', color: 'hsl(var(--accent))' },
  'data-driven': { label: 'Data-Driven', emoji: '📊', color: '#fff' },
  'thought-leadership': { label: 'Thought Leadership', emoji: '🧠', color: '#F59E0B' },
};

// Fallback for any unmapped angle
const DEFAULT_ANGLE = { label: 'Draft', emoji: '📄', color: '#6B7280' };

interface Props {
  draft: Draft;
  selected: boolean;
  onSelect: () => void;
}

const DraftCard: React.FC<Props> = ({ draft, selected, onSelect }) => {
  // Safe access: if angle not mapped, use default
  const info = ANGLE_LABELS[draft.angle] ?? DEFAULT_ANGLE;
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  // Guard against missing seo_score (e.g., if it's undefined)
  const seoScore = draft.seo_score ?? 0;
  const offset = circumference - (seoScore / 100) * circumference;

  return (
    <div
      className={`card draft-card animate-slide-up${selected ? ' selected' : ''}`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
      aria-pressed={selected}
    >
      <div className="draft-angle-badge" style={{ position: 'absolute', top: 24, right: 24 }}>
        <span className="badge badge-primary">
          {info.emoji} {info.label}
        </span>
      </div>

      <div style={{ marginBottom: 20, paddingRight: 80 }}>
        <h3 style={{ fontSize: '1.4rem', lineHeight: 1.2, color: '#fff' }}>
          {draft.title}
        </h3>
      </div>

      <p style={{ fontSize: '0.9rem', marginBottom: 24, flex: 1, color: 'hsla(var(--text-main) / 0.6)' }}>
        {draft.meta_description}
      </p>

      <div className="seo-score-container">
        <div className="seo-ring">
          <svg className="seo-ring-svg" width="48" height="48">
            <circle className="seo-ring-bg" cx="24" cy="24" r={radius} />
            <circle
              className="seo-ring-fill"
              cx="24" cy="24" r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'hsla(var(--text-main) / 0.4)', letterSpacing: '0.05em' }}>
            SEO Score
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'hsl(var(--accent))' }}>
            {seoScore}%
          </div>
        </div>

        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'hsla(var(--text-main) / 0.4)', letterSpacing: '0.05em' }}>
            Words
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fff' }}>
            {draft.word_count}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <button
          className={`btn btn-block ${selected ? 'btn-primary' : 'btn-secondary'}`}
          onClick={(e) => { e.stopPropagation(); onSelect(); }}
        >
          {selected ? '✅ Selection Confirmed' : 'Choose This Path'}
        </button>
      </div>
    </div>
  );
};

export default DraftCard;