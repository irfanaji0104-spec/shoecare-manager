import { formatCompactRupiah, formatRupiah } from '../lib/format';

function niceMax(value) {
  if (value <= 0) return 100000;
  const power = 10 ** Math.floor(Math.log10(value));
  const fraction = value / power;
  let niceFraction;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 2.5) niceFraction = 2.5;
  else if (fraction <= 5) niceFraction = 5;
  else niceFraction = 10;
  return niceFraction * power;
}

const INCOME_COLOR = '#126b52';
const EXPENSE_COLOR = '#c08a68';

/**
 * Grafik batang berpasangan: pemasukan (aksen hijau) vs pengeluaran (tanah liat).
 * Memakai SVG murni agar ringan dan tetap tajam di semua ukuran layar.
 */
export default function CashflowChart({ buckets = [] }) {
  if (!buckets.length) return null;

  const width = 760;
  const height = 280;
  const padding = { top: 18, right: 12, bottom: 38, left: 66 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const rawMax = Math.max(100000, ...buckets.map((bucket) => Math.max(bucket.income, bucket.expense)));
  const maxValue = niceMax(rawMax);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxValue * ratio));

  const groupWidth = plotWidth / buckets.length;
  const barWidth = Math.min(24, Math.max(4, groupWidth * 0.22));
  const barGap = Math.min(5, Math.max(1.5, barWidth * 0.3));
  const labelStep = Math.max(1, Math.ceil(buckets.length / 8));
  const yFor = (value) => padding.top + plotHeight * (1 - value / maxValue);

  return (
    <div className="chart-wrap">
      <svg
        className="cashflow-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Grafik perbandingan pemasukan dan pengeluaran"
      >
        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke={tick === 0 ? 'rgba(30,29,25,0.22)' : 'rgba(30,29,25,0.08)'}
                strokeWidth="1"
              />
              <text
                x={padding.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                fill="#7b7569"
              >
                {formatCompactRupiah(tick)}
              </text>
            </g>
          );
        })}

        {buckets.map((bucket, index) => {
          const centerX = padding.left + groupWidth * index + groupWidth / 2;
          const incomeHeight = Math.max(0, plotHeight * (bucket.income / maxValue));
          const expenseHeight = Math.max(0, plotHeight * (bucket.expense / maxValue));
          const incomeX = centerX - barGap / 2 - barWidth;
          const expenseX = centerX + barGap / 2;
          const baseY = padding.top + plotHeight;
          const showLabel = index % labelStep === 0 || index === buckets.length - 1;

          return (
            <g key={bucket.key}>
              <rect
                x={incomeX}
                y={baseY - incomeHeight}
                width={barWidth}
                height={incomeHeight}
                rx={2}
                fill={INCOME_COLOR}
              >
                <title>{`${bucket.fullLabel} — Pemasukan: ${formatRupiah(bucket.income)}`}</title>
              </rect>
              <rect
                x={expenseX}
                y={baseY - expenseHeight}
                width={barWidth}
                height={expenseHeight}
                rx={2}
                fill={EXPENSE_COLOR}
              >
                <title>{`${bucket.fullLabel} — Pengeluaran: ${formatRupiah(bucket.expense)}`}</title>
              </rect>
              {showLabel && (
                <text
                  x={centerX}
                  y={height - 14}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                  fill="#7b7569"
                >
                  {bucket.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
