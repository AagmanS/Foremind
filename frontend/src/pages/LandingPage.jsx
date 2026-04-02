import { useState, useRef } from 'react';
import {
  BarChart2, Zap, Leaf, Eye, ArrowRight,
  ChevronRight, Database, Cpu, Sliders, TrendingUp,
  CheckCircle, Activity
} from 'lucide-react';

const FEATURES = [
  {
    Icon: BarChart2,
    color: 'rgba(74,222,128,0.12)',
    iconColor: 'var(--primary)',
    title: 'XGBoost Demand Forecasting',
    badge: 'Core Engine',
    desc: 'Upload your weekly EV sales spreadsheet. The system automatically engineers lag features, rolling averages, and seasonality signals, then trains an XGBoost regressor — a state-of-the-art gradient boosting model — in seconds. You receive a point forecast plus a 95% confidence interval so you can plan inventory with statistical certainty.',
    bullets: ['Lag-1 & Lag-2 momentum features', 'Rolling 4-week average', 'Month & week seasonality encoding', '95% confidence interval output'],
  },
  {
    Icon: Zap,
    color: 'rgba(129,140,248,0.12)',
    iconColor: 'var(--accent)',
    title: 'Real-Time Event Adjustment',
    badge: 'News AI',
    desc: 'Every forecast is automatically refined using live global news. The system fetches articles related to oil prices, supply chains, geopolitics, and EV market trends from NewsAPI, then runs VADER sentiment analysis to compute an "Event Impact Score". This score shifts the forecast up or down based on whether the news sentiment is bullish or bearish for EV demand.',
    bullets: ['Live NewsAPI integration', 'VADER compound sentiment scoring', 'Oil/War vs Recession classification', 'Transparent adjustment formula'],
  },
  {
    Icon: Leaf,
    color: 'rgba(74,222,128,0.08)',
    iconColor: '#86efac',
    title: 'Green Sustainability Score',
    badge: 'ESG Metric',
    desc: 'A proprietary 0–100 score evaluating the environmental efficiency of your supply chain. It penalizes long transport distances (up to 30 pts), high fuel index (up to 20 pts), and overstock waste — excess inventory relative to the demand forecast (up to 50 pts). The result is an actionable scorecard with concrete recommendations.',
    bullets: ['Transport distance penalty (0-30)', 'Fuel price index factor (0-20)', 'Overstock waste penalty (0-50)', 'Actionable recommendation text'],
  },
  {
    Icon: Eye,
    color: 'rgba(251,191,36,0.1)',
    iconColor: 'var(--warn)',
    title: 'SHAP Explainability',
    badge: 'Interpretable AI',
    desc: 'Every prediction comes with a SHAP (SHapley Additive exPlanations) summary plot showing exactly which features — unit price, holiday flag, sales momentum, fuel index — drove the forecast and by how much. Positive SHAP values push the prediction up; negative ones pull it down. The system also converts SHAP data into plain-English business insights.',
    bullets: ['TreeExplainer for XGBoost', 'Feature impact direction & magnitude', 'Auto-generated text insights', 'Business-language interpretation'],
  },
];

const STEPS = [
  { Icon: Database, n: '01', title: 'Upload Data', desc: 'Upload your weekly EV sales Excel or CSV file. The system auto-detects Walmart-format datasets and maps columns accordingly.' },
  { Icon: Cpu, n: '02', title: 'Model Trains', desc: 'XGBoost trains on engineered features including lag values, rolling means, and time-based signals. Training completes in seconds.' },
  { Icon: Sliders, n: '03', title: 'Set Scenario', desc: "Define next week's unit price, holiday flag, and promo status. All other features default to the last known row in your dataset." },
  { Icon: TrendingUp, n: '04', title: 'Get Forecast', desc: 'Receive a base prediction, news-adjusted forecast, Green Score, text insights, and an AI-generated recommendation report.' },
];

export default function LandingPage({ onEnter }) {
  const [activeFeature, setActiveFeature] = useState(null);
  const featuresRef = useRef(null);

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing">
      {/* ── Navbar ── */}
      <nav className="landing-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="logo-icon">
            <Activity size={18} color="#0b0e13" />
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Demand Forecasting</span>
        </div>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
          <span
            style={{ color: 'var(--text2)', fontSize: '0.88rem', cursor: 'pointer', transition: 'color 0.2s' }}
            onMouseEnter={e => e.target.style.color = 'var(--text)'}
            onMouseLeave={e => e.target.style.color = 'var(--text2)'}
            onClick={scrollToFeatures}
          >
            Features
          </span>
          <button className="btn btn-primary" onClick={onEnter} style={{ padding: '0.5rem 1.2rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            Open Dashboard <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="landing-hero">
        <div className="hero-glow" />

        <div className="hero-eyebrow anim-fadeup">
          <Zap size={12} /> AI-Powered · Event-Aware · Explainable
        </div>

        <h1 className="hero-title anim-fadeup anim-delay-1">
          Forecast EV Demand<br />
          with <span className="highlight">Intelligence</span>
        </h1>

        <p className="hero-sub anim-fadeup anim-delay-2">
          Upload your weekly sales data and get next-week predictions powered by XGBoost,
          adjusted in real time by global news sentiment — with full SHAP explainability
          and a sustainability scorecard.
        </p>
        
        <div className="anim-fadeup anim-delay-2" style={{ 
          marginBottom: '2.5rem', 
          fontSize: '0.8rem', 
          color: 'var(--text3)',
          background: 'rgba(255,255,255,0.03)',
          padding: '0.5rem 1rem',
          borderRadius: 8,
          border: '1px solid var(--border)'
        }}>
          <span style={{ fontWeight: 600, color: 'var(--primary)' }}>NOTE:</span> This implementation is currently customized for the <strong style={{ color: 'var(--text)' }}>Voltacore</strong> organization based on their proprietary weekly sales history and regional demand signals.
        </div>

        <div className="hero-actions anim-fadeup anim-delay-3">
          <button className="btn btn-primary" style={{ fontSize: '1rem', padding: '0.85rem 2rem', gap: '0.5rem' }} onClick={onEnter}>
            <TrendingUp size={18} /> Get Started — It's Free
          </button>
          <span style={{ color: 'var(--text3)', fontSize: '0.85rem' }}>No account needed · Runs locally</span>
        </div>

        {/* Stat strip */}
        <div style={{
          display: 'flex', gap: '3rem', marginTop: '3.5rem',
          padding: '1.5rem 2.5rem', background: 'var(--card)',
          border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
          flexWrap: 'wrap', justifyContent: 'center'
        }} className="anim-fadeup anim-delay-3">
          {[
            { num: 'XGBoost', label: 'ML Engine' },
            { num: 'VADER', label: 'Sentiment Analysis' },
            { num: 'SHAP', label: 'Explainability' },
            { num: '95%', label: 'Confidence Interval' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center', minWidth: 90 }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary)' }}>{s.num}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section ref={featuresRef} id="features" style={{ padding: '4rem', maxWidth: 1100, margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(129,140,248,0.1)', color: 'var(--accent)', fontSize: '0.75rem', fontWeight: 600, padding: '0.3rem 0.8rem', borderRadius: 99, border: '1px solid rgba(129,140,248,0.3)', marginBottom: '1rem' }}>
            <Eye size={12} /> Full Feature Breakdown
          </div>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '0.75rem' }}>
            Everything inside the platform
          </h2>
          <p style={{ color: 'var(--text2)', fontSize: '0.95rem', maxWidth: 560, margin: '0 auto' }}>
            A complete AI forecasting pipeline — click any feature to explore it in detail.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="feature-card"
              style={{ cursor: 'pointer', borderColor: activeFeature === i ? 'var(--primary-d)' : undefined }}
              onClick={() => setActiveFeature(activeFeature === i ? null : i)}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: activeFeature === i ? '1rem' : 0 }}>
                <div className="feature-icon" style={{ background: f.color, color: f.iconColor, marginBottom: 0 }}>
                  <f.Icon size={20} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                    <div className="feature-title" style={{ marginBottom: 0 }}>{f.title}</div>
                    <span style={{ fontSize: '0.68rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: 99, background: f.color, color: f.iconColor }}>{f.badge}</span>
                  </div>
                  <div className="feature-desc">{f.desc.slice(0, 100)}…</div>
                </div>
                <ChevronRight size={16} color="var(--text3)" style={{ transform: activeFeature === i ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0, marginTop: 2 }} />
              </div>

              {activeFeature === i && (
                <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text2)', lineHeight: 1.65, marginBottom: '1rem' }}>{f.desc}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {f.bullets.map(b => (
                      <div key={b} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--text2)' }}>
                        <CheckCircle size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                        {b}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* How It Works */}
        <div style={{ marginTop: '5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 8 }}>How It Works</h2>
            <p style={{ color: 'var(--text2)', fontSize: '0.88rem' }}>4 steps from raw data to actionable predictions</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
            {STEPS.map((step) => (
              <div key={step.n} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
                <step.Icon size={22} color="var(--primary)" style={{ marginBottom: '1rem', opacity: 0.8 }} />
                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary)', opacity: 0.2, lineHeight: 1, marginBottom: '0.5rem' }}>
                  {step.n}
                </div>
                <div style={{ fontWeight: 700, marginBottom: '0.5rem', fontSize: '0.95rem' }}>{step.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text2)', lineHeight: 1.55 }}>{step.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div style={{
          marginTop: '4rem', textAlign: 'center',
          padding: '3.5rem 2rem', background: 'var(--card)',
          border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
          position: 'relative', overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 0, rgba(74,222,128,0.07), transparent 60%)', pointerEvents: 'none' }} />
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>
            Ready to forecast smarter?
          </h2>
          <p style={{ color: 'var(--text2)', marginBottom: '2rem', fontSize: '0.9rem' }}>
            Start with your own data or use the included sample Walmart dataset. No sign-up, no cloud.
          </p>
          <button className="btn btn-primary" style={{ fontSize: '1rem', padding: '0.9rem 2.5rem', gap: '0.5rem' }} onClick={onEnter}>
            <TrendingUp size={18} /> Launch Dashboard
          </button>
        </div>
      </section>

      <div className="bg-blobs">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>
    </div>
  );
}
