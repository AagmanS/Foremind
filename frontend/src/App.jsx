import { useState, useEffect } from 'react';
import { apiStatus } from './api';
import LandingPage from './pages/LandingPage';
import UploadPage from './pages/UploadPage';
import ForecastPage from './pages/ForecastPage';
import {
  Upload, TrendingUp, Home, Activity
} from 'lucide-react';
import './index.css';

const NAV_ITEMS = [
  { id: 'upload',   Icon: Upload,    label: 'Upload & Use Model' },
  { id: 'forecast', Icon: TrendingUp, label: 'Forecast' },
];

export default function App() {
  const [view, setView]             = useState('landing');
  const [activePage, setActivePage] = useState('upload');
  const [trainData, setTrainData]   = useState(null);
  const [modelReady, setModelReady] = useState(false);

  useEffect(() => {
    apiStatus().then(s => {
      if (s.is_trained) setModelReady(true);
    }).catch(() => {});
  }, []);

  const handleTrained = (data) => {
    setTrainData(data);
    setModelReady(true);
    setActivePage('forecast');
  };

  if (view === 'landing') {
    return <LandingPage onEnter={() => setView('dashboard')} />;
  }

  return (
    <div className="app-shell">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">
            <Activity size={18} color="#0b0e13" />
          </div>
          <span className="logo-text">Demand Forecasting</span>
        </div>

        <div className="nav-section">
          <div className="nav-label">Navigation</div>
          {NAV_ITEMS.map(({ id, Icon, label }) => (
            <div
              key={id}
              className={`nav-item ${activePage === id ? 'active' : ''}`}
              onClick={() => setActivePage(id)}
            >
              <Icon size={16} />
              {label}
              {id === 'forecast' && modelReady && (
                <span className="badge badge-green" style={{ marginLeft: 'auto', fontSize: '0.65rem' }}>Ready</span>
              )}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="nav-item" onClick={() => setView('landing')} style={{ fontSize: '0.82rem' }}>
            <Home size={15} /> Back to Home
          </div>

          <div style={{ marginTop: '1.25rem', padding: '0.75rem', background: 'var(--bg3)', borderRadius: 10 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text3)', marginBottom: 4 }}>Model Status</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: modelReady ? 'var(--primary)' : 'var(--danger)',
                boxShadow: modelReady ? '0 0 6px var(--primary)' : '0 0 6px var(--danger)',
              }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                {modelReady ? 'XGBoost Trained' : 'Not Trained'}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main">
        <header className="topbar">
          <div>
            <div className="topbar-title">
              {activePage === 'upload' ? 'Upload & Use Model' : 'Demand Forecast'}
            </div>
            <div className="topbar-subtitle">
              {activePage === 'upload'
                ? 'Upload your weekly EV sales data and the model will train automatically'
                : 'Generate event-aware demand predictions with SHAP explainability and insights'}
            </div>
          </div>
          <div className="topbar-right">
            {modelReady && (
              <div className="topbar-badge">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', display: 'inline-block' }} />
                Model live
              </div>
            )}
          </div>
        </header>

        {activePage === 'upload' && (
          <UploadPage onTrained={handleTrained} />
        )}

        {activePage === 'forecast' && !modelReady && (
          <div className="page-content flex-center" style={{ flexDirection: 'column', gap: '1rem', height: '60vh' }}>
            <TrendingUp size={48} color="var(--text3)" />
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>No Model Trained Yet</div>
            <div className="card-sub">Upload your data to train the model before generating forecasts.</div>
            <button className="btn btn-primary" onClick={() => setActivePage('upload')}>
              Go to Upload & Use Model
            </button>
          </div>
        )}

        {activePage === 'forecast' && modelReady && (
          <ForecastPage trainData={trainData} />
        )}
      </div>

      <div className="bg-blobs">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>
    </div>
  );
}
