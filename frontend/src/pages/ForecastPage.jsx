import { useState } from 'react';
import { apiForecast } from '../api';
import {
  ComposedChart, Area, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceArea, Cell, LabelList, ReferenceLine
} from 'recharts';
import {
  TrendingUp, TrendingDown,
  Sliders, Calendar, Percent,
  DollarSign, Newspaper, Leaf, Eye,
  ArrowUpRight, ArrowDownRight,
  AlertTriangle, CheckCircle2, Info, ChevronDown, ChevronUp,
  Lightbulb, Package, Truck, MinusIcon
} from 'lucide-react';

// ─── Icon map (string key → component) ──────────────────────────────────────
const ICONS = {
  DollarSign, Calendar, Percent, TrendingUp, Info,
  Package, AlertTriangle, CheckCircle2, Newspaper, Leaf, Truck,
};

function DynIcon({ name, size = 16, color }) {
  const Ic = ICONS[name];
  if (!Ic) return null;
  return <Ic size={size} color={color} />;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const today = new Date();
const thisWeek = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function CustomTooltip({ active, payload, label }) {
  if (active && payload?.length) {
    const t = payload[0]?.payload?.type;
    const color = t === 'forecast' ? 'var(--primary)' : t === 'bridge' ? 'var(--warn)' : 'var(--accent)';
    const label2 = t === 'forecast' ? 'Mar 2026 Forecast' : t === 'bridge' ? 'Bridge Week' : 'Actual';
    return (
      <div style={{ background: 'var(--card)', border: '1px solid var(--border2)', borderRadius: 10, padding: '0.75rem 1rem', fontSize: '0.82rem' }}>
        <div style={{ color: 'var(--text2)', marginBottom: 4 }}>{label}</div>
        <div style={{ color, fontWeight: 700 }}>
          {label2}: {Number(payload[0]?.value).toLocaleString()} units
        </div>
      </div>
    );
  }
  return null;
}

// ─── SHAP Insight Engine (returns plain data, no JSX) ──────────────────────
function buildShapInsights({ futureHoliday, futureProm, price, avgPrice, baseForecast, confLow, confHigh }) {
  const insights = [];
  const avg = avgPrice ?? price;
  const priceDelta = ((price - avg) / avg * 100).toFixed(1);
  const range = confHigh - confLow;
  const uncertainty = ((range / baseForecast) * 100).toFixed(1);

  if (Math.abs(priceDelta) > 2) {
    insights.push({
      iconKey: 'DollarSign',
      color: 'var(--accent)',
      title: 'Price Sensitivity',
      text: price > avg
        ? `Unit price is ${priceDelta}% above the historical average ($${avg.toFixed(2)}). The model's Unit_Price_USD feature will generate a negative SHAP contribution — expect demand suppression compared to baseline.`
        : `Unit price is ${Math.abs(priceDelta)}% below the historical average. Lower price is a positive demand driver contributing upward pressure on the forecast.`,
    });
  } else {
    insights.push({
      iconKey: 'DollarSign',
      color: 'var(--text3)',
      title: 'Price Neutral',
      text: `Unit price ($${price}) is within 2% of the historical average ($${avg.toFixed(2)}). Price will have minimal SHAP impact — other features dominate this forecast.`,
    });
  }

  insights.push({
    iconKey: 'Calendar',
    color: futureHoliday ? 'var(--warn)' : 'var(--text3)',
    title: futureHoliday ? 'Holiday Effect Active' : 'No Holiday Effect',
    text: futureHoliday
      ? 'Holiday_Flag is ON. This is historically one of the highest-ranked SHAP features — holiday weeks exhibit significant demand spikes with strong upward contributions.'
      : 'No holiday flag set. Holiday_Flag contributes a neutral-to-negative SHAP value, meaning demand follows its standard trend without seasonal amplification.',
  });

  if (futureProm) {
    insights.push({
      iconKey: 'Percent',
      color: 'var(--primary)',
      title: 'Promotion Boost',
      text: 'Promotion_Flag is active. Promotional periods typically generate strong positive SHAP contributions by accelerating purchase decisions and capturing price-sensitive segments.',
    });
  }

  insights.push({
    iconKey: 'TrendingUp',
    color: 'var(--primary)',
    title: 'Momentum (Lag Feature)',
    text: 'Lag_1 (last week\'s actual sales) is the most influential time-series feature. It captures sales momentum and typically accounts for 25–40% of total feature importance in the SHAP summary.',
  });

  insights.push({
    iconKey: 'Info',
    color: +uncertainty > 30 ? 'var(--danger)' : +uncertainty > 15 ? 'var(--warn)' : 'var(--primary)',
    title: `Forecast Uncertainty: ${uncertainty}%`,
    text: +uncertainty > 30
      ? `The 95% CI is wide (${Math.round(confLow).toLocaleString()} – ${Math.round(confHigh).toLocaleString()} units). High residual variance — plan inventory conservatively near the lower bound.`
      : +uncertainty > 15
        ? `Moderate uncertainty (±${Math.round(range / 2)} units). Consider stocking to the midpoint with a 10–15% safety buffer.`
        : `Low uncertainty (±${Math.round(range / 2)} units). High model confidence — confident inventory planning is appropriate.`,
  });

  return insights;
}

// ─── Recommendation Engine (returns plain data, no JSX) ─────────────────────
function buildRecommendations({ result, params, avgPrice }) {
  const recs = [];
  const { base_forecast, adjusted_forecast, conf_low, conf_high, green, event } = result;
  const inventory = green?.inventory ?? 0;
  const greenScore = green?.score ?? 0;
  const adjDirection = event?.direction;
  const adjustedDelta = adjusted_forecast - base_forecast;
  const avg = avgPrice ?? params.future_price;

  // Inventory vs Demand
  const invRatio = inventory > 0 ? inventory / base_forecast : 0;
  if (invRatio > 1.3) {
    recs.push({
      type: 'warning', iconKey: 'Package',
      title: 'Overstock Risk Detected',
      text: `Current inventory (${Math.round(inventory).toLocaleString()} units) exceeds forecasted demand (${Math.round(base_forecast).toLocaleString()}) by ${Math.round(invRatio * 100 - 100)}%. Consider pausing new procurement, running a short promotion to clear buffer stock, or redistributing to higher-demand channels.`,
    });
  } else if (inventory < base_forecast * 0.85) {
    recs.push({
      type: 'danger', iconKey: 'AlertTriangle',
      title: 'Stock Shortage Risk',
      text: `Inventory (${Math.round(inventory).toLocaleString()} units) falls short of forecasted demand (${Math.round(base_forecast).toLocaleString()}). Potential lost sales: ~${Math.round(base_forecast - inventory).toLocaleString()} units. Initiate emergency procurement and expedite delivery immediately.`,
    });
  } else {
    recs.push({
      type: 'success', iconKey: 'CheckCircle2',
      title: 'Inventory Well Balanced',
      text: `Inventory (${Math.round(inventory).toLocaleString()} units) is well matched to forecast (${Math.round(base_forecast).toLocaleString()}). No urgent procurement action required. Maintain this stocking ratio as a standard operating threshold.`,
    });
  }

  // Event adjustment
  if (Math.abs(adjustedDelta) > 100) {
    recs.push({
      type: adjDirection === 'Increase' ? 'success' : 'warning',
      iconKey: 'Newspaper',
      title: adjDirection === 'Increase'
        ? 'News Signals Demand Uplift — Act on it'
        : 'News Signals Demand Suppression — Hedge',
      text: adjDirection === 'Increase'
        ? `Global sentiment (${event.type}) is bullish for EV demand. Model projects +${Math.round(adjustedDelta).toLocaleString()} units above base. Consider upping fulfillment capacity and deploying marketing to capitalize.`
        : `Current news (${event.type}) generates headwinds. Model projects ${Math.round(Math.abs(adjustedDelta)).toLocaleString()} fewer units than base. Reduce variable cost commitments and delay optional procurement this week.`,
    });
  }

  // Green Score
  if (greenScore < 50) {
    recs.push({
      type: 'danger', iconKey: 'Truck',
      title: 'Critical Green Score — Reduce Supply Chain Impact',
      text: `Score ${Math.round(greenScore)}/100 is in the critical range. Transport distance (${green.transport_km} km) and fuel index (${green.fuel_index}) are major penalties. Action: source from regional suppliers under 500 km, consolidate shipments, and reduce overstock buffer urgently.`,
    });
  } else if (greenScore < 80) {
    recs.push({
      type: 'warning', iconKey: 'Leaf',
      title: 'Moderate Green Score — Optimization Opportunity',
      text: `Score ${Math.round(greenScore)}/100 is moderate. To break into the Excellent tier (80+): reduce transport distance, target overstock below 10%, and explore alternative logistics during high-fuel-index periods. A 10-point improvement is achievable in 2–3 weeks.`,
    });
  } else {
    recs.push({
      type: 'success', iconKey: 'Leaf',
      title: 'Excellent Sustainability — Maintain & Report',
      text: `Score ${Math.round(greenScore)}/100 is excellent. Supply chain is operating efficiently with minimal waste. Document these parameters as your standard benchmark. Consider publishing this KPI in ESG reports as a competitive differentiator.`,
    });
  }

  // Price strategy
  const priceDelta = params.future_price - avg;
  if (Math.abs(priceDelta) > avg * 0.05) {
    recs.push({
      type: 'info', iconKey: 'DollarSign',
      title: priceDelta > 0 ? 'Price Above Average — Monitor Elasticity' : 'Price Below Average — Volume Opportunity',
      text: priceDelta > 0
        ? `At $${params.future_price.toFixed(2)}, price is ${((priceDelta / avg) * 100).toFixed(1)}% above historical avg ($${avg.toFixed(2)}). If model shows suppression, consider reducing by $${(priceDelta * 0.3).toFixed(2)} to find the demand-optimal point while protecting margin.`
        : `Pricing at $${params.future_price.toFixed(2)} is ${(Math.abs(priceDelta) / avg * 100).toFixed(1)}% below average — creating volume upside. Ensure gross margin remains viable. If inventory is tight, a slight price increase may optimize revenue without dampening demand.`,
    });
  }

  return recs;
}

// ─── Type colors ─────────────────────────────────────────────────────────────
const TYPE_COLOR = {
  warning: 'var(--warn)',
  danger: 'var(--danger)',
  success: 'var(--primary)',
  info: 'var(--accent)',
};
const TYPE_BG = {
  warning: 'rgba(251,191,36,0.05)',
  danger: 'rgba(248,113,113,0.05)',
  success: 'rgba(74,222,128,0.05)',
  info: 'rgba(129,140,248,0.05)',
};
const TYPE_BORDER = {
  warning: 'rgba(251,191,36,0.2)',
  danger: 'rgba(248,113,113,0.2)',
  success: 'rgba(74,222,128,0.2)',
  info: 'rgba(129,140,248,0.2)',
};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ForecastPage({ trainData }) {
  const [params, setParams] = useState({
    future_price: trainData?.avg_price ?? 50,
    future_holiday: false,
    future_promo: false,
    api_key: 'b736fbf9d44443ee9dd83589303e75a8',
  });
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState('');
  const [newsOpen, setNewsOpen] = useState(false);

  const set = (k, v) => setParams(p => ({ ...p, [k]: v }));

  const runForecast = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await apiForecast(params);
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch (e) {
      setError('Network error — ensure the Flask API is running on port 5000.');
    }
    setLoading(false);
  };

  const chartData = result
    ? (() => {
        // Build unified array — each point has:
        //   name, historicalSales (actual), marchBar (March forecast), bridgeBar (bridge)
        const hist = result.chart.dates.map((d, i) => ({
          name: d,
          type: result.chart.types[i],
          historicalSales: result.chart.types[i] === 'actual'  ? result.chart.sales[i] : null,
          bridgeBar:       result.chart.types[i] === 'bridge'  ? result.chart.sales[i] : null,
          marchBar:        result.chart.types[i] === 'forecast'? result.chart.sales[i] : null,
          // conf interval for March bars
          confLow:         result.chart.types[i] === 'forecast' && result.weekly_forecasts
            ? (result.weekly_forecasts.find(w => w.date === result.chart.dates[i])?.conf_low ?? null)
            : null,
          confHigh:        result.chart.types[i] === 'forecast' && result.weekly_forecasts
            ? (result.weekly_forecasts.find(w => w.date === result.chart.dates[i])?.conf_high ?? null)
            : null,
        }));
        return hist;
      })()
    : [];

  // Only compute derived data when result is available
  const shapInsights = result
    ? buildShapInsights({
        futureHoliday: params.future_holiday,
        futureProm: params.future_promo,
        price: params.future_price,
        avgPrice: trainData?.avg_price,
        baseForecast: result.base_forecast,
        confLow: result.conf_low,
        confHigh: result.conf_high,
      })
    : [];

  const recs = result
    ? buildRecommendations({ result, params, avgPrice: trainData?.avg_price })
    : [];

  const greenScore = result?.green?.score ?? 0;
  const greenColor = greenScore >= 80 ? 'var(--primary)' : greenScore >= 50 ? 'var(--warn)' : 'var(--danger)';

  return (
    <div className="page-content" style={{ maxWidth: 1120, margin: '0 auto' }}>

      {/* Header */}
      <div className="flex-between" style={{ marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 4 }}>Demand Forecast — March 2026</h2>
          <p className="card-sub">
            Rolling recursive forecast from last historical data point through Mar 31, 2026 · Run date:{' '}
            <strong style={{ color: 'var(--text)' }}>{thisWeek}</strong>
          </p>
        </div>
      </div>

      {/* Top 2-col grid: controls + results */}
      <div className="grid-2" style={{ gap: '1.5rem' }}>

        {/* ── LEFT: Controls ── */}
        <div className="flex-col gap-3">
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <Sliders size={16} color="var(--primary)" />
              <div className="card-title">Next-Week Scenario</div>
            </div>

            <div className="flex-col gap-2">
              <div className="input-group">
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <DollarSign size={13} /> Unit Price (USD)
                </label>
                <input
                  className="input-field"
                  type="number"
                  step="0.01"
                  value={params.future_price}
                  onChange={e => set('future_price', parseFloat(e.target.value) || 0)}
                />
                {trainData?.avg_price && (
                  <span style={{ fontSize: '0.74rem', color: 'var(--text3)' }}>
                    Historical avg: ${trainData.avg_price.toFixed(2)}
                  </span>
                )}
              </div>

              <div className="toggle-wrap">
                <span className="toggle-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Calendar size={14} /> Holiday Week?
                </span>
                <label className="toggle">
                  <input type="checkbox" checked={params.future_holiday} onChange={e => set('future_holiday', e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
              </div>

              <div className="toggle-wrap">
                <span className="toggle-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Percent size={14} /> Promotion Active?
                </span>
                <label className="toggle">
                  <input type="checkbox" checked={params.future_promo} onChange={e => set('future_promo', e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
              </div>

              <div className="input-group">
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Newspaper size={13} /> NewsAPI Key
                </label>
                <input
                  className="input-field"
                  type="password"
                  value={params.api_key}
                  onChange={e => set('api_key', e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="info-box danger" style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                {error}
              </div>
            )}

            <button
              className="btn btn-primary"
              style={{ marginTop: '1.25rem', width: '100%', gap: '0.5rem' }}
              onClick={runForecast}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span style={{
                    width: 16, height: 16, borderRadius: '50%',
                    border: '2px solid rgba(0,0,0,0.2)',
                    borderTopColor: '#000',
                    animation: 'spin 0.7s linear infinite',
                    display: 'inline-block',
                    flexShrink: 0,
                  }} />
                  Running forecast…
                </>
              ) : (
                <><TrendingUp size={16} /> Generate Forecast</>
              )}
            </button>
          </div>
        </div>

        {/* ── RIGHT: Output ── */}
        <div className="flex-col gap-3">
          {!result && !loading && (
            <div className="card flex-center" style={{ height: 220, flexDirection: 'column', gap: '0.75rem', border: '1px dashed var(--border2)' }}>
              <TrendingUp size={32} color="var(--text3)" />
              <div className="card-sub">Configure parameters and click Generate Forecast</div>
            </div>
          )}

          {loading && (
            <div className="card flex-center" style={{ height: 220, gap: '1rem', flexDirection: 'column' }}>
              <div className="spinner" />
              <div className="card-sub">Running XGBoost + fetching live news…</div>
            </div>
          )}

          {result && (
            <>
              {/* ── Summary stat strip ── */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
                <div className="card" style={{ borderColor: 'var(--primary-d)', padding: '0.9rem' }}>
                  <div className="card-sub" style={{ marginBottom: '0.3rem', fontSize: '0.72rem' }}>First Mar Week</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>
                    {Math.round(result.base_forecast).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: 4 }}>{result.future_date}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text3)', marginTop: 2 }}>
                    CI: {Math.round(result.conf_low).toLocaleString()}–{Math.round(result.conf_high).toLocaleString()}
                  </div>
                </div>

                <div className="card" style={{ padding: '0.9rem' }}>
                  <div className="card-sub" style={{ marginBottom: '0.3rem', fontSize: '0.72rem' }}>Adjusted (News)</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1, color: result.event?.direction === 'Increase' ? 'var(--primary)' : result.event?.direction === 'Decrease' ? 'var(--danger)' : 'var(--text)' }}>
                    {Math.round(result.adjusted_forecast).toLocaleString()}
                  </div>
                  <div style={{ marginTop: 6 }}>
                    {result.event?.direction === 'Increase' ? (
                      <span className="badge badge-green" style={{ fontSize: '0.65rem' }}><ArrowUpRight size={10} /> +{Math.abs(result.adjustment_pct).toFixed(1)}%</span>
                    ) : result.event?.direction === 'Decrease' ? (
                      <span className="badge badge-red" style={{ fontSize: '0.65rem' }}><ArrowDownRight size={10} /> -{Math.abs(result.adjustment_pct).toFixed(1)}%</span>
                    ) : (
                      <span className="badge badge-yellow" style={{ fontSize: '0.65rem' }}><MinusIcon size={10} /> Neutral</span>
                    )}
                  </div>
                </div>

                <div className="card" style={{ padding: '0.9rem' }}>
                  <div className="card-sub" style={{ marginBottom: '0.3rem', fontSize: '0.72rem' }}>March Total (Base)</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}>
                    {result.march_summary ? Math.round(result.march_summary.total).toLocaleString() : '—'}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text3)', marginTop: 4 }}>
                    {result.march_summary?.weeks_count} weeks · avg {result.march_summary ? Math.round(result.march_summary.average_weekly).toLocaleString() : '—'}/wk
                  </div>
                </div>

                <div className="card" style={{ padding: '0.9rem' }}>
                  <div className="card-sub" style={{ marginBottom: '0.3rem', fontSize: '0.72rem' }}>March Total (Adj)</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--warn)', lineHeight: 1 }}>
                    {result.march_summary ? Math.round(result.march_summary.adjusted_total).toLocaleString() : '—'}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text3)', marginTop: 4 }}>after news adjustment</div>
                </div>
              </div>

              {/* ── March weekly breakdown ── */}
              {result.weekly_forecasts && result.weekly_forecasts.length > 0 && (
                <div className="card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Calendar size={15} color="var(--primary)" />
                    <div className="card-title">March 2026 — Week-by-Week Forecast</div>
                    <span className="badge badge-green" style={{ marginLeft: 'auto', fontSize: '0.65rem' }}>Rolling Recursive Forecast</span>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Week</th>
                          <th style={{ textAlign: 'right' }}>Predicted Sales</th>
                          <th style={{ textAlign: 'right' }}>95% Low</th>
                          <th style={{ textAlign: 'right' }}>95% High</th>
                          <th style={{ textAlign: 'right' }}>Range</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.weekly_forecasts.filter(w => w.month === 3).map((w, i) => (
                          <tr key={w.date}>
                            <td style={{ fontWeight: 600 }}>{w.week_label}</td>
                            <td style={{ textAlign: 'right', color: 'var(--primary)', fontWeight: 700 }}>
                              {Math.round(w.predicted_sales).toLocaleString()}
                            </td>
                            <td style={{ textAlign: 'right', color: 'var(--text3)' }}>{Math.round(w.conf_low).toLocaleString()}</td>
                            <td style={{ textAlign: 'right', color: 'var(--text3)' }}>{Math.round(w.conf_high).toLocaleString()}</td>
                            <td style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--text3)' }}>
                              ±{Math.round((w.conf_high - w.conf_low) / 2).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ marginTop: '0.6rem', fontSize: '0.75rem', color: 'var(--text3)' }}>
                    Lag chain: each week's prediction feeds as Lag_1 into the next week · historical data ends {result.march_summary?.last_data_date}
                  </div>
                </div>
              )}

              {/* ── Chart: ComposedChart with distinct March bars ── */}
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <TrendingUp size={15} color="var(--primary)" />
                      <div className="card-title">Feb History + March 2026 Week-by-Week Forecast</div>
                    </div>
                    <div className="card-sub" style={{ marginTop: 2 }}>Historical actuals (area) vs March 2026 predicted demand (bars) with 95% confidence range</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text3)', alignItems: 'flex-end' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 22, height: 3, background: 'linear-gradient(90deg,#818cf8,#6366f1)', borderRadius: 2, display: 'inline-block' }} />
                      Historical actuals
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 14, height: 14, background: 'rgba(74,222,128,0.3)', border: '2px solid #4ade80', borderRadius: 3, display: 'inline-block' }} />
                      March 2026 forecast
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 1, height: 14, background: 'rgba(255,255,255,0.35)', display: 'inline-block', borderStyle: 'dashed', borderWidth: '0 0 0 2px', borderColor: 'rgba(255,255,255,0.4)' }} />
                      95% confidence range
                    </span>
                  </div>
                </div>

                {/* Main chart */}
                <div style={{ height: 320 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 32, right: 32, left: 10, bottom: 4 }}>
                      <defs>
                        <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#818cf8" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#818cf8" stopOpacity={0.05} />
                        </linearGradient>
                        <linearGradient id="marchBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4ade80" stopOpacity={1} />
                          <stop offset="100%" stopColor="#22c55e" stopOpacity={0.8} />
                        </linearGradient>
                      </defs>

                      {/* Shaded March zone background */}
                      {chartData.find(d => d.type === 'forecast') && (
                        <ReferenceArea
                          x1={chartData.find(d => d.type === 'forecast')?.name}
                          x2={chartData[chartData.length - 1]?.name}
                          fill="rgba(74,222,128,0.06)"
                          stroke="rgba(74,222,128,0.3)"
                          strokeWidth={1}
                          strokeDasharray="6 4"
                          label={{ value: 'MARCH 2026 FORECAST WINDOW', position: 'insideTopLeft', fill: '#4ade80', fontSize: 11, fontWeight: 700, dy: -24, dx: 10 }}
                        />
                      )}

                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 9, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={v => v.slice(5)} // show MM-DD only
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                        width={50}
                        tickFormatter={v => v.toLocaleString()}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const point = payload[0]?.payload;
                          const isMarch = point?.type === 'forecast';
                          const isActual = point?.type === 'actual';
                          const val = isMarch ? point.marchBar : isActual ? point.historicalSales : point.bridgeBar;
                          return (
                            <div style={{ background: 'var(--card)', border: `1px solid ${isMarch ? 'rgba(74,222,128,0.4)' : 'var(--border2)'}`, borderRadius: 10, padding: '0.75rem 1rem', fontSize: '0.82rem', minWidth: 180 }}>
                              <div style={{ color: 'var(--text2)', marginBottom: 6, fontWeight: 600 }}>{label}</div>
                              {isMarch ? (
                                <>
                                  <div style={{ color: '#4ade80', fontWeight: 800, fontSize: '1rem' }}>
                                    {Math.round(val).toLocaleString()} units
                                  </div>
                                  <div style={{ color: 'var(--text3)', fontSize: '0.75rem', marginTop: 4 }}>March 2026 Forecast</div>
                                  {point.confLow && (
                                    <div style={{ color: 'var(--text3)', fontSize: '0.74rem', marginTop: 2 }}>
                                      95% CI: {Math.round(point.confLow).toLocaleString()} – {Math.round(point.confHigh).toLocaleString()}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <>
                                  <div style={{ color: '#818cf8', fontWeight: 700 }}>{Math.round(val ?? 0).toLocaleString()} units</div>
                                  <div style={{ color: 'var(--text3)', fontSize: '0.75rem', marginTop: 4 }}>Historical Actual</div>
                                </>
                              )}
                            </div>
                          );
                        }}
                      />

                      {/* Historical area */}
                      <Area
                        type="monotone"
                        dataKey="historicalSales"
                        stroke="#818cf8"
                        strokeWidth={2.5}
                        fill="url(#histGrad)"
                        dot={{ fill: '#818cf8', stroke: 'var(--bg2)', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, fill: '#818cf8' }}
                        connectNulls={false}
                        name="Actual"
                      />

                      {/* Bridge line (weeks between history end and March) */}
                      <Line
                        type="monotone"
                        dataKey="bridgeBar"
                        stroke="#fbbf24"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={{ fill: '#fbbf24', stroke: 'var(--bg2)', strokeWidth: 2, r: 4 }}
                        connectNulls={false}
                        name="Bridge"
                      />

                      {/* March forecast BARS — the hero of the chart */}
                      <Bar
                        dataKey="marchBar"
                        name="Mar 2026 Forecast"
                        fill="url(#marchBarGrad)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={40}
                      >
                        {chartData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.type === 'forecast' ? 'url(#marchBarGrad)' : 'transparent'}
                            stroke={entry.type === 'forecast' ? '#4ade80' : 'none'}
                            strokeWidth={1}
                          />
                        ))}
                        {/* Value labels on top of each bar */}
                        <LabelList
                          dataKey="marchBar"
                          position="top"
                          formatter={v => v != null ? Math.round(v).toLocaleString() : ''}
                          style={{ fill: '#4ade80', fontSize: 11, fontWeight: 700 }}
                        />
                      </Bar>

                      {/* Confidence interval lines for March bars */}
                      {chartData.filter(d => d.type === 'forecast').map((d, i) => (
                        <ReferenceLine
                          key={`ci-${i}`}
                          x={d.name}
                          stroke="rgba(74,222,128,0.4)"
                          strokeWidth={1}
                          strokeDasharray="3 2"
                          label={false}
                        />
                      ))}

                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                {/* CI strip below chart */}
                {result.weekly_forecasts?.filter(w => w.month === 3).length > 0 && (
                  <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: `repeat(${result.weekly_forecasts.filter(w => w.month === 3).length}, 1fr)`, gap: '0.5rem' }}>
                    {result.weekly_forecasts.filter(w => w.month === 3).map((w) => (
                      <div
                        key={w.date}
                        style={{
                          background: 'rgba(74,222,128,0.07)',
                          border: '1px solid rgba(74,222,128,0.2)',
                          borderRadius: 8,
                          padding: '0.5rem 0.4rem',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ fontSize: '0.68rem', color: 'var(--text3)', marginBottom: 2 }}>{w.week_label}</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#4ade80' }}>{Math.round(w.predicted_sales).toLocaleString()}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text3)', marginTop: 1 }}>±{Math.round((w.conf_high - w.conf_low) / 2)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Full-width sections ── */}
      {result && (
        <>
          <hr className="divider" />

          {/* Event + Green */}
          <div className="grid-2" style={{ gap: '1.25rem', marginBottom: '1.5rem' }}>

            {/* Event card */}
            <div className="card">
              <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Newspaper size={15} color="var(--accent)" />
                  <div className="card-title">Real-Time Event Adjustment</div>
                </div>
                <span className={`badge badge-${result.event?.direction === 'Increase' ? 'green' : result.event?.direction === 'Decrease' ? 'red' : 'yellow'}`}>
                  {result.event?.type} · {result.event?.sensitivity}
                </span>
              </div>

              <div className="info-box" style={{ marginBottom: '0.75rem' }}>
                {result.event?.interpretation}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '0.75rem' }}>
                {[
                  { label: 'Sentiment', value: result.event?.raw_score?.toFixed(3) },
                  { label: 'Event Type', value: result.event?.type },
                  { label: 'EV Sensitivity', value: result.event?.sensitivity },
                ].map(({ label, value }) => (
                  <div key={label} style={{ textAlign: 'center', padding: '0.75rem', background: 'var(--bg3)', borderRadius: 10 }}>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>{value}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text3)', marginTop: 2 }}>{label}</div>
                  </div>
                ))}
              </div>

              <button
                className="btn btn-ghost"
                style={{ fontSize: '0.8rem', padding: '0.3rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                onClick={() => setNewsOpen(o => !o)}
              >
                {newsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {newsOpen ? 'Hide' : 'Show'} top headlines ({result.event?.news?.length ?? 0})
              </button>

              {newsOpen && result.event?.news?.length > 0 && (
                <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {result.event.news.map((n, i) => (
                    <div key={i} style={{ fontSize: '0.79rem', color: 'var(--text2)', padding: '0.5rem 0.75rem', background: 'var(--bg3)', borderRadius: 8, lineHeight: 1.5 }}>
                      <strong style={{ color: 'var(--text3)' }}>{i + 1}.</strong> {n.slice(0, 200)}…
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Green Score */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Leaf size={15} color="var(--primary)" />
                <div className="card-title">Green Sustainability Score</div>
                <div style={{ marginLeft: 'auto', fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.5rem', borderRadius: 6, color: 'var(--text3)' }}>ESG AI Audit</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                <svg width="110" height="110" viewBox="0 0 110 110" style={{ flexShrink: 0 }}>
                  <circle cx="55" cy="55" r="46" fill="none" stroke="var(--bg3)" strokeWidth="10" />
                  <circle
                    cx="55" cy="55" r="46"
                    fill="none" stroke={greenColor} strokeWidth="10"
                    strokeDasharray={`${(greenScore / 100) * 289} 289`}
                    strokeDashoffset="72"
                    strokeLinecap="round"
                    transform="rotate(-90 55 55)"
                    style={{ transition: 'stroke-dasharray 1s ease' }}
                  />
                  <text x="55" y="49" textAnchor="middle" fill="white" fontSize="20" fontWeight="800">{Math.round(greenScore)}</text>
                  <text x="55" y="65" textAnchor="middle" fill="#64748b" fontSize="9">/100</text>
                </svg>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.83rem', color: 'var(--text2)', marginBottom: '0.75rem', lineHeight: 1.5 }}>
                    {result.green.recommendation}
                  </div>
                  {[
                    { label: 'Transport', value: `${result.green.transport_km} km`, Icon: Truck },
                    { label: 'Fuel Index', value: result.green.fuel_index, Icon: Info },
                    { label: 'Inventory', value: `${Math.round(result.green.inventory).toLocaleString()} units`, Icon: Package },
                  ].map(({ label, value, Icon: Ic }) => (
                    <div key={label} className="flex-between" style={{ fontSize: '0.78rem', marginBottom: '0.3rem' }}>
                      <span style={{ color: 'var(--text3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Ic size={11} /> {label}
                      </span>
                      <span style={{ fontWeight: 600 }}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Calculation explanation */}
              <div style={{ 
                marginTop: '0.4rem', 
                padding: '0.8rem', 
                background: 'rgba(255,255,255,0.03)', 
                borderRadius: 10, 
                border: '1px solid var(--border)',
                fontSize: '0.74rem',
                color: 'var(--text3)',
                lineHeight: 1.6
              }}>
                <div style={{ fontWeight: 700, color: 'var(--text2)', marginBottom: '0.2rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Info size={12} /> How is this calculated?
                </div>
                The score is out of 100, penalizing three key vectors:
                <ul style={{ paddingLeft: '1rem', marginTop: '0.2rem' }}>
                  <li><strong>Logistics (30%):</strong> Penalty starts after 200km transport distance (-1pt / 20km).</li>
                  <li><strong>Fuel Impact (20%):</strong> High Fuel Price Index ({'>'}0.5) reduces efficiency score (-5pts / 0.1).</li>
                  <li><strong>Inventory Waste (50%):</strong> Excess overstock relative to March forecast (-5pts / 10% overstock).</li>
                </ul>
              </div>
            </div>
          </div>

          {/* SHAP Image + Insights */}
          <div className="grid-2" style={{ gap: '1.25rem', marginBottom: '1.5rem' }}>
            {result.shap_image && (
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Eye size={15} color="var(--warn)" />
                  <div className="card-title">SHAP Feature Importance</div>
                </div>
                <div className="card-sub" style={{ marginBottom: '1rem' }}>
                  Red = high feature value · Blue = low value · X-axis = impact on forecast units
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', background: 'white', borderRadius: 12, padding: '1rem', overflow: 'hidden' }}>
                  <img
                    src={`data:image/png;base64,${result.shap_image}`}
                    alt="SHAP summary"
                    style={{ maxWidth: '100%', maxHeight: 340, objectFit: 'contain' }}
                  />
                </div>
              </div>
            )}

            {/* SHAP Text Insights */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <Lightbulb size={15} color="var(--warn)" />
                <div className="card-title">Feature Insights (SHAP)</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {shapInsights.map((ins, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem', background: 'var(--bg3)', borderRadius: 10 }}>
                    <DynIcon name={ins.iconKey} size={15} color={ins.color} />
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem', color: ins.color }}>
                        {ins.title}
                      </div>
                      <div style={{ fontSize: '0.79rem', color: 'var(--text2)', lineHeight: 1.55 }}>
                        {ins.text}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Recommendations */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <Lightbulb size={16} color="var(--primary)" />
              <div className="card-title" style={{ fontSize: '1.05rem' }}>AI Recommendations</div>
              <span className="badge badge-green" style={{ marginLeft: 'auto' }}>Personalized analysis</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
              {recs.map((rec, i) => (
                <div
                  key={i}
                  style={{
                    padding: '1.1rem',
                    borderRadius: 12,
                    border: `1px solid ${TYPE_BORDER[rec.type] ?? 'var(--border)'}`,
                    background: TYPE_BG[rec.type] ?? 'transparent',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                    <DynIcon name={rec.iconKey} size={15} color={TYPE_COLOR[rec.type]} />
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: TYPE_COLOR[rec.type] }}>
                      {rec.title}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text2)', lineHeight: 1.6 }}>
                    {rec.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
