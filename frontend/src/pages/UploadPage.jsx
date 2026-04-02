import { useState, useCallback } from 'react';
import { apiUploadAndTrain } from '../api';
import {
  UploadCloud, FileSpreadsheet, CheckCircle, AlertCircle,
  RefreshCw, ArrowRight, Info
} from 'lucide-react';

const REQUIRED_COLS = [
  'Date','Weekly_Sales_Units','Unit_Price_USD','Unit_Cost_USD',
  'Current_Inventory_Units','Transport_Distance_km','Fuel_Price_Index',
  'Holiday_Flag','Promotion_Flag'
];

const STEPS = ['Upload Data', 'Process Info', 'Generate Forecast'];

export default function UploadPage({ onTrained }) {
  const [dragging, setDragging]  = useState(false);
  const [file, setFile]          = useState(null);
  const [status, setStatus]      = useState('idle'); // idle | loading | success | error
  const [result, setResult]      = useState(null);
  const [error, setError]        = useState('');

  const handleFile = useCallback((f) => {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx'].includes(ext)) {
      setError('Only .csv or .xlsx files are supported.');
      return;
    }
    setFile(f);
    setError('');
    setStatus('idle');
    setResult(null);
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleTrain = async () => {
    setStatus('loading');
    setError('');
    const fd = new FormData();
    if (file) fd.append('file', file);
    const data = await apiUploadAndTrain(fd);
    if (data.error) {
      setError(data.error);
      setStatus('error');
    } else {
      setResult(data);
      setStatus('success');
    }
  };

  const currentStep = status === 'success' ? 2 : status === 'loading' ? 1 : 0;

  return (
    <div className="page-content" style={{ maxWidth: 860, margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 6 }}>Upload & Use Model</h2>
        <p className="card-sub">Upload your weekly EV sales data. The XGBoost model trains on it and prepares instant forecasts.</p>
      </div>

      {/* Step indicator */}
      <div className="steps" style={{ marginBottom: '2rem' }}>
        {STEPS.map((s, i) => (
          <div className="step-item" key={s}>
            <div className={`step-num ${i < currentStep ? 'done' : i === currentStep ? 'active' : ''}`}>
              {i < currentStep ? <CheckCircle size={14} /> : i + 1}
            </div>
            <span className={`step-text ${i === currentStep ? 'active' : ''}`}>{s}</span>
          </div>
        ))}
      </div>

      {/* Upload zone */}
      <div
        className={`upload-zone ${dragging ? 'dragging' : ''}`}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input').click()}
        style={{ marginBottom: '1.25rem' }}
      >
        <input
          id="file-input"
          type="file"
          accept=".csv,.xlsx"
          style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])}
        />
        {file ? (
          <>
            <FileSpreadsheet size={40} color="var(--primary)" style={{ marginBottom: '0.75rem' }} />
            <div className="upload-title" style={{ color: 'var(--primary)' }}>{file.name}</div>
            <div className="upload-sub">{(file.size / 1024).toFixed(1)} KB — click to replace</div>
          </>
        ) : (
          <>
            <UploadCloud size={40} color="var(--text3)" style={{ marginBottom: '0.75rem' }} />
            <div className="upload-title">Drop your file here, or click to browse</div>
            <div className="upload-sub">Supports Excel (.xlsx) and CSV (.csv)</div>
          </>
        )}
      </div>

      {/* Required columns */}
      <div className="card card-sm" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Info size={15} color="var(--accent)" />
          <div className="card-title">Required Columns</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {REQUIRED_COLS.map(col => (
            <span key={col} className="badge badge-blue">{col}</span>
          ))}
        </div>
        <div className="card-sub" style={{ marginTop: '0.75rem' }}>
          Using a Walmart-format CSV? The system auto-maps and synthesizes missing columns.
        </div>
      </div>

      {error && (
        <div className="info-box danger" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Success results */}
      {status === 'success' && result && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="flex-between" style={{ marginBottom: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: 4 }}>
                <CheckCircle size={16} color="var(--primary)" />
                <div className="card-title">Data Loaded Successfully</div>
              </div>
              <div className="card-sub">
                {result.rows} rows detected · {result.date_range?.start} → {result.date_range?.end}
              </div>
            </div>
            <span className="badge badge-green">Ready to Predict</span>
          </div>

          {/* Data preview table */}
          {result.preview && (
            <div style={{ overflowX: 'auto' }}>
              <div className="card-sub" style={{ marginBottom: '0.5rem' }}>Last 5 rows preview:</div>
              <table className="data-table">
                <thead>
                  <tr>{result.columns?.slice(0, 8).map(c => <th key={c}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {result.preview.map((row, i) => (
                    <tr key={i}>
                      {result.columns?.slice(0, 8).map(c => (
                        <td key={c}>{typeof row[c] === 'number' ? (Number.isInteger(row[c]) ? row[c] : row[c].toFixed(2)) : String(row[c] ?? '—')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2" style={{ marginTop: '0.5rem' }}>
        <button
          className="btn btn-primary"
          onClick={handleTrain}
          disabled={status === 'loading'}
          style={{ minWidth: 200, gap: '0.5rem' }}
        >
          {status === 'loading'
            ? <><RefreshCw size={15} style={{ animation: 'spin 0.7s linear infinite' }} /> Processing…</>
            : status === 'success'
              ? <><RefreshCw size={15} /> Re-Load Data</>
              : <><UploadCloud size={15} /> Upload & Use Model</>
          }
        </button>

        {status === 'success' && (
          <button className="btn btn-primary" onClick={() => onTrained(result)} style={{ gap: '0.5rem' }}>
            Continue to Forecast <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
