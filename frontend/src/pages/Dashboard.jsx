import React, { useState, useEffect, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement,
  BarElement
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { ArrowUpRight, ChevronRight, Filter, Sparkles } from 'lucide-react';
import { metricsData, chartData, pillarsData, transactionsData } from '../data/mockData';
import GaugeChart from '../components/GaugeChart';
import AnimatedCounter from '../components/AnimatedCounter';
import AnimatedProgressBar from '../components/AnimatedProgressBar';
import { useData } from '../context/DataContext';
import { generateLiveDashboard } from '../api/dashboard';

const LS_DASH = 'capitalize_live_dashboard';

function loadCachedLive(filename) {
  if (!filename) return null;
  try {
    const raw = localStorage.getItem(LS_DASH);
    if (!raw) return null;
    const { filename: fn, payload } = JSON.parse(raw);
    if (fn === filename) return payload;
  } catch {
    /* ignore */
  }
  return null;
}

function saveCachedLive(filename, payload) {
  if (!filename || !payload) return;
  localStorage.setItem(LS_DASH, JSON.stringify({ filename, payload }));
}

const MOCK_CASH_WIDTHS = [
  { day: 'Mon', inflowWidth: 38, outflowWidth: 22 },
  { day: 'Tue', inflowWidth: 52, outflowWidth: 18 },
  { day: 'Wed', inflowWidth: 30, outflowWidth: 28 },
  { day: 'Thu', inflowWidth: 48, outflowWidth: 24 },
  { day: 'Fri', inflowWidth: 44, outflowWidth: 20 },
];

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler, ArcElement, BarElement
);

const Dashboard = () => {
  const { uploadedFile } = useData();
  const storedFile =
    uploadedFile ||
    localStorage.getItem('capitalize_last_file') ||
    localStorage.getItem('capitalize_uploaded_file');

  const [live, setLive] = useState(() => loadCachedLive(storedFile));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLive(loadCachedLive(storedFile));
  }, [storedFile]);

  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isTablet, setIsTablet] = useState(window.innerWidth <= 1024);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      setIsTablet(window.innerWidth <= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const runGenerate = async () => {
    if (!storedFile) return;
    setLoading(true);
    setError('');
    try {
      const data = await generateLiveDashboard(storedFile);
      setLive(data);
      saveCachedLive(storedFile, data);
    } catch (e) {
      const detail = e?.response?.data?.detail || e.message || 'Request failed';
      setError(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setLoading(false);
    }
  };

  const lineChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeInOutQuart' },
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Plus Jakarta Sans', size: isMobile ? 10 : 12 } } }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'var(--color-border)' },
          ticks: { font: { family: 'Plus Jakarta Sans', size: isMobile ? 10 : 12 } }
        },
        x: {
          grid: { display: false },
          ticks: {
            font: { family: 'Plus Jakarta Sans', size: isMobile ? 10 : 12 },
            maxTicksLimit: isMobile ? 4 : 8
          }
        }
      }
    }),
    [isMobile]
  );

  const lineChartData = useMemo(() => {
    const labels = live?.chart?.labels?.length ? live.chart.labels : chartData.labels;
    const revenue = live?.chart?.revenue?.length ? live.chart.revenue : chartData.revenue;
    const expenses = live?.chart?.expenses?.length ? live.chart.expenses : chartData.expenses;
    return {
      labels,
      datasets: [
        {
          label: 'Revenue (credits)',
          data: revenue,
          borderColor: 'var(--color-primary)',
          backgroundColor: 'rgba(43, 132, 234, 0.1)',
          fill: true,
          tension: 0.4
        },
        {
          label: 'Expenses (debits)',
          data: expenses,
          borderColor: 'var(--color-text-muted)',
          borderDash: [5, 5],
          fill: false,
          tension: 0.4
        }
      ]
    };
  }, [live]);

  const pillars = live?.pillars?.length ? live.pillars : pillarsData;
  const txRows = live?.transactions?.length ? live.transactions : transactionsData.slice(0, 5);
  const cashBars =
    live?.cash_flow_bars?.length === 5 ? live.cash_flow_bars : MOCK_CASH_WIDTHS;

  const netRev = live?.headline?.net_revenue ?? 108420;
  const netTrend = live?.headline?.net_revenue_trend ?? '+18%';
  const cashFlow = live?.headline?.active_cash_flow ?? 432650;
  const cashTrend = live?.headline?.active_cash_flow_trend ?? '+4.2%';
  const creditVal = live?.credit_score ?? metricsData.creditScore.value;
  const creditTrendLabel = live?.credit_trend_label ?? `${metricsData.creditScore.trend} vs last month`;

  const chartHeight = isMobile ? '180px' : isTablet ? '220px' : '280px';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Live data actions */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '1rem 1.25rem',
          borderColor: live ? 'var(--color-success)' : 'var(--color-border)',
        }}
      >
        <div style={{ flex: '1 1 240px' }}>
          <div className="text-meta mb-1">Live dashboard</div>
          {storedFile ? (
            <div className="text-body" style={{ fontWeight: 600 }}>
              File: <span style={{ color: 'var(--color-primary)' }}>{storedFile}</span>
              {live?.ai?.from_cache && (
                <span className="text-meta" style={{ marginLeft: '8px' }}>(cached — no extra Gemini call)</span>
              )}
            </div>
          ) : (
            <div className="text-body" style={{ color: 'var(--color-text-muted)' }}>
              Upload a CSV (onboarding or upload in the app) to build charts from your data.
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}
          disabled={!storedFile || loading}
          onClick={runGenerate}
        >
          <Sparkles size={18} />
          {loading ? 'Generating…' : live ? 'Regenerate AI dashboard' : 'Generate AI dashboard'}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: '#fee2e2',
            border: '1px solid #fca5a5',
            borderRadius: '10px',
            padding: '0.85rem 1.25rem',
            fontSize: '0.88rem',
            color: '#991b1b',
          }}
        >
          {error}
        </div>
      )}

      {live?.ai?.gemini_error && !live?.ai?.executive_summary && (
        <div
          className="card"
          style={{
            background: '#fffbeb',
            borderColor: '#fcd34d',
            fontSize: '0.85rem',
            color: '#92400e',
            lineHeight: 1.5,
          }}
        >
          <strong>Gemini:</strong> Your charts are live from the CSV. AI narrative was skipped (
          <span style={{ wordBreak: 'break-word' }}>{live.ai.gemini_error}</span>). Try{' '}
          <code style={{ fontSize: '0.8rem' }}>GEMINI_MODEL=gemini-2.0-flash</code> in <code>backend/.env</code> if your key supports it.
        </div>
      )}

      {live?.ai?.executive_summary && (
        <div className="card" style={{ background: 'linear-gradient(135deg, #f0f9ff 0%, #fff 100%)', borderColor: '#bfdbfe' }}>
          <div className="text-meta mb-2" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
            AI summary (Gemini)
          </div>
          <p className="text-body" style={{ lineHeight: 1.65, marginBottom: live.ai.recommendations?.length ? '1rem' : 0 }}>
            {live.ai.executive_summary}
          </p>
          {live.ai.recommendations?.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#334155', fontSize: '0.9rem', lineHeight: 1.6 }}>
              {live.ai.recommendations.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!live && storedFile && !loading && !error && (
        <p className="text-meta" style={{ marginTop: '-8px' }}>
          Click <strong>Generate AI dashboard</strong> to pull numbers from your CSV and run one Gemini request (then cached for that file).
        </p>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : isTablet ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
          gap: isMobile ? '12px' : '24px',
        }}
      >
        <MetricCard
          title="Net Revenue"
          value={<AnimatedCounter targetValue={Math.abs(netRev)} prefix={netRev < 0 ? '-₹' : '₹'} isCurrency={true} />}
          trend={netTrend}
          dropdown="Latest month"
        />
        <MetricCard
          title="Active Cash Flow"
          value={<AnimatedCounter targetValue={Math.abs(cashFlow)} prefix={cashFlow < 0 ? '-₹' : '₹'} isCurrency={true} />}
          trend={cashTrend}
          showBar={true}
        />
        <div
          className="card metric-card"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '0.5rem',
            }}
          >
            <div>
              <div className="text-meta mb-1">Credit Score</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} className="text-badge text-success mb-2">
                <ArrowUpRight size={14} /> {creditTrendLabel}
              </div>
            </div>
            <a href="/score" className="text-primary text-btn" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              Details <ChevronRight size={16} />
            </a>
          </div>
          <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <GaugeChart value={creditVal} max={live?.credit_score_max ?? metricsData.creditScore.max} />
          </div>
        </div>
      </div>

      <div
        className="dashboard-middle-section"
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : isTablet ? '55fr 45fr' : '60fr 40fr',
          gap: isMobile ? '12px' : '24px',
        }}
      >
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <h3 className="text-card-title">Financial Analytics</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select className="btn-outline text-body" style={{ padding: '0.25rem 0.5rem' }}>
                <option>{live ? 'From your file' : 'This year'}</option>
              </select>
              <button className="btn-outline text-body" style={{ padding: '0.25rem 0.5rem' }}>
                <Filter size={14} /> Filters
              </button>
            </div>
          </div>
          <div style={{ height: chartHeight }}>
            <Line data={lineChartData} options={lineChartOptions} />
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 className="text-card-title mb-6">Credit Pillar Breakdown</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {pillars.map((pillar, idx) => (
                <div key={pillar.name || idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }} className="text-meta mb-1">
                    <span>{pillar.name}</span>
                    <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>{pillar.score}/100</span>
                  </div>
                  <AnimatedProgressBar score={pillar.score} color={pillar.color} />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="text-metric" style={{ fontSize: '24px' }}>
                  <AnimatedCounter targetValue={live ? creditVal : 73.9} decimals={live ? 0 : 1} suffix={live ? ' /100' : '%'} />
                </div>
                <div className="text-meta">{live ? 'From your upload' : 'Since last upload'}</div>
              </div>
              <a href="/score" className="text-primary text-btn" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                See Details <ChevronRight size={16} />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
          gap: isMobile ? '12px' : '24px',
        }}
      >
        <div className="card">
          <h3 className="text-card-title mb-2">Cash Flow by Weekday</h3>
          <div className="text-meta mb-1">Net flow pattern (recent uploads)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <span className="text-metric" style={{ fontSize: '24px' }}>
              <AnimatedCounter
                targetValue={Math.abs(cashFlow)}
                prefix={cashFlow < 0 ? '-₹' : '₹'}
                isCurrency={true}
              />
            </span>
            <span className="badge badge-success text-delta">{cashTrend}</span>
          </div>
          <div style={{ height: '200px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
              {cashBars.map((row) => (
                <div key={row.day} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div className="text-meta" style={{ width: '36px' }}>
                    {row.day}
                  </div>
                  <div style={{ flex: 1, display: 'flex', gap: '0.25rem' }}>
                    <div
                      style={{
                        height: '20px',
                        width: `${row.inflowWidth}%`,
                        backgroundColor: 'var(--color-primary-light)',
                        borderRadius: '4px',
                      }}
                    />
                    <div
                      style={{
                        height: '20px',
                        width: `${row.outflowWidth}%`,
                        backgroundColor: 'var(--color-primary)',
                        borderRadius: '4px',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 className="text-card-title">Top Transactions</h3>
            <a href="/transactions" className="text-primary text-btn" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              See Details <ChevronRight size={16} />
            </a>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                  <th className="text-th" style={{ paddingBottom: '0.5rem' }}>
                    Description
                  </th>
                  <th className="text-th" style={{ paddingBottom: '0.5rem' }}>
                    Amount
                  </th>
                  <th className="text-th" style={{ paddingBottom: '0.5rem' }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {txRows.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.75rem 0' }}>
                      <div className="text-body" style={{ fontWeight: '600' }}>
                        {tx.description}
                      </div>
                      <div className="text-meta">
                        {tx.category} • {tx.date}
                      </div>
                    </td>
                    <td className="text-body" style={{ padding: '0.75rem 0', fontWeight: '600' }}>
                      {tx.type === 'Credit' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '0.75rem 0' }}>
                      <span
                        className={`badge text-badge ${tx.status === 'Credited' ? 'badge-success' : 'badge-danger'}`}
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, trend, dropdown, showBar }) => (
  <div className="card metric-card">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
      <div className="text-meta" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {title} <span style={{ backgroundColor: 'var(--color-bg)', padding: '2px 4px', borderRadius: '4px' }}>i</span>
      </div>
      {dropdown && (
        <select
          className="text-meta"
          style={{
            border: '1px solid var(--color-border)',
            borderRadius: '4px',
            padding: '2px 4px',
            outline: 'none',
            backgroundColor: 'transparent',
            minHeight: 'auto',
          }}
        >
          <option>{dropdown}</option>
        </select>
      )}
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1rem' }}>
      <div>
        <div className="text-metric mb-2">{value}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} className="text-badge text-success">
          <span className="badge badge-success text-delta">{trend}</span>
          <span className="text-meta" style={{ color: 'var(--color-success)' }}>
            vs prior month
          </span>
        </div>
      </div>
      {showBar && (
        <div className="desktop-only" style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '40px' }}>
          <div style={{ width: '8px', height: '60%', backgroundColor: 'var(--color-primary)', borderRadius: '2px' }} />
          <div style={{ width: '8px', height: '80%', backgroundColor: 'var(--color-primary-light)', borderRadius: '2px' }} />
          <div style={{ width: '8px', height: '40%', backgroundColor: 'var(--color-primary)', borderRadius: '2px' }} />
          <div style={{ width: '8px', height: '100%', backgroundColor: 'var(--color-primary-light)', borderRadius: '2px' }} />
        </div>
      )}
    </div>
    <a href="/transactions" className="text-primary text-btn" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      See Details <ChevronRight size={16} />
    </a>
  </div>
);

export default Dashboard;
