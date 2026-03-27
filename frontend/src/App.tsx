import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import InputPage from './pages/InputPage';
import DraftSelectionPage from './pages/DraftSelectionPage';
import AdaptationReviewPage from './pages/PublishPage'; 
import FinalPublishPage from './pages/FinalPublishPage';
import './index.css';

const Navigation: React.FC = () => {
  const location = useLocation();
  const getStepClass = (path: string) => {
    if (location.pathname === path) return 'nav-step active';
    const paths = ['/', '/select', '/adapt', '/publish'];
    if (paths.indexOf(location.pathname) > paths.indexOf(path)) return 'nav-step complete';
    return 'nav-step';
  };

  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <span className="dot" /> CONTENT<span className="gradient-text">FLOW</span>
      </div>
      <ul className="nav-steps">
        <li className={getStepClass('/')}>
          <span className="nav-step-num">1</span> Input
        </li>
        <span className="nav-sep">/</span>
        <li className={getStepClass('/select')}>
          <span className="nav-step-num">2</span> Select
        </li>
        <span className="nav-sep">/</span>
        <li className={getStepClass('/adapt')}>
          <span className="nav-step-num">3</span> Adapt
        </li>
        <span className="nav-sep">/</span>
        <li className={getStepClass('/publish')}>
          <span className="nav-step-num">4</span> Publish
        </li>
      </ul>
      <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-dim))', fontWeight: 700, letterSpacing: '0.1em' }}>
        PREMIUM v1.0
      </div>
    </nav>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <div className="app-shell">
        <div className="bg-blobs">
          <div className="blob blob-1" />
          <div className="blob blob-2" />
          <div className="blob blob-3" />
        </div>
        <Navigation />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<InputPage />} />
            <Route path="/select" element={<DraftSelectionPage />} />
            <Route path="/adapt" element={<AdaptationReviewPage />} />
            <Route path="/publish" element={<FinalPublishPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
