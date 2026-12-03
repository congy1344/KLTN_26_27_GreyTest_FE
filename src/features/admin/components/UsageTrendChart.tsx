import { useId, useState } from 'react';
import type { TrendPoint } from '../types';

interface UsageTrendChartProps {
  points: TrendPoint[];
  granularity?: 'day' | 'month' | 'year';
  unitLabel?: string;
  ariaLabel?: string;
  formatAxisValue?: (value: number) => string;
}

function formatBucketLabel(bucket: string, granularity: 'day' | 'month' | 'year'): string {
  try {
    const date = new Date(bucket);
    if (isNaN(date.getTime())) return bucket;

    if (granularity === 'year') {
      return date.getFullYear().toString();
    }
    if (granularity === 'month') {
      return `T${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear().toString().slice(2)}`;
    }
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  } catch {
    return bucket;
  }
}

function formatFullBucket(bucket: string, granularity: 'day' | 'month' | 'year'): string {
  try {
    const date = new Date(bucket);
    if (isNaN(date.getTime())) return bucket;

    if (granularity === 'year') {
      return `Năm ${date.getFullYear()}`;
    }
    if (granularity === 'month') {
      return `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`;
    }
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return bucket;
  }
}

/**
 * Đồ thị biểu diễn xu hướng dạng đường lên xuống (Line / Area Curve Chart).
 * Thể hiện rõ các mốc thăng trầm, đỉnh nhọn, đáy và biến thiên theo Ngày, Tháng, Năm.
 */
export function UsageTrendChart({
  points,
  granularity = 'day',
  unitLabel = 'lượt',
  ariaLabel = 'Biểu đồ xu hướng sử dụng',
  formatAxisValue,
}: UsageTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const gradientId = useId();

  if (!points || !points.length) {
    return (
      <div className="flex h-56 items-center justify-center rounded-base border border-dashed border-border-default bg-neutral-primary-soft/50">
        <p className="text-center text-xs text-body-subtle">Chưa có dữ liệu trong khoảng thời gian này.</p>
      </div>
    );
  }

  const totals = points.map((p) => p.total);
  const rawMax = Math.max(...totals, 0);
  const maximum = rawMax <= 0 ? 5 : Math.ceil(rawMax * 1.15);
  const avgVal = Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
  const totalSum = totals.reduce((a, b) => a + b, 0);

  // SVG Dimension constants
  const svgWidth = 800;
  const svgHeight = 220;
  const paddingLeft = formatAxisValue ? 52 : 36;
  const paddingRight = 24;
  const paddingTop = 20;
  const paddingBottom = 35;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // Calculate coordinates for each data point
  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? paddingLeft + chartWidth / 2
        : paddingLeft + (i / (points.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (p.total / maximum) * chartHeight;
    return { x, y, point: p, index: i };
  });

  // Construct smooth bezier curve path for continuous up-and-down lines
  let lineD = '';
  if (coords.length === 1) {
    lineD = `M ${coords[0].x - 30},${coords[0].y} L ${coords[0].x + 30},${coords[0].y}`;
  } else if (coords.length > 1) {
    lineD = `M ${coords[0].x},${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX = (curr.x + next.x) / 2;
      lineD += ` C ${cpX},${curr.y} ${cpX},${next.y} ${next.x},${next.y}`;
    }
  }

  // Vùng tô nhẹ dưới đường biểu đồ.
  const bottomY = paddingTop + chartHeight;
  const areaD =
    coords.length > 1
      ? `${lineD} L ${coords[coords.length - 1].x},${bottomY} L ${coords[0].x},${bottomY} Z`
      : '';

  // Determine interval for displaying X labels without collision
  const step = Math.max(1, Math.ceil(points.length / 10));

  const activePoint = hoveredIndex !== null && coords[hoveredIndex] ? coords[hoveredIndex] : null;

  return (
    <div className="space-y-3">
      {/* Quick stats banner (Cố định chiều cao và không gian badge để chống nhảy khung hình khi hover) */}
      <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 text-xs min-h-[52px] sm:min-h-[28px]">
        <div className="flex items-center gap-4 text-body-subtle shrink-0">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full bg-brand" />
            <span>Tổng: <strong className="text-heading font-sans tabular-nums font-bold">{totalSum.toLocaleString()}</strong> {unitLabel}</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full bg-success" />
            <span>Đỉnh cao: <strong className="text-heading font-sans tabular-nums font-bold">{rawMax.toLocaleString()}</strong> {unitLabel !== 'lượt' ? unitLabel : ''}</span>
          </span>
          <span className="hidden sm:inline-flex lg:hidden xl:inline-flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full bg-brand-softer" />
            <span>Trung bình: <strong className="text-heading font-sans tabular-nums font-bold">{avgVal.toLocaleString()}</strong> {unitLabel !== 'lượt' ? unitLabel : ''}</span>
          </span>
        </div>

        <div className="flex items-center justify-start sm:justify-end min-w-0 flex-1 min-h-[24px]">
          <div
            className={`max-w-full truncate whitespace-nowrap rounded-control bg-brand-softer px-2.5 py-0.5 text-xs font-semibold text-fg-brand-strong transition-opacity duration-150 ${
              activePoint ? 'opacity-100' : 'opacity-0 pointer-events-none select-none'
            }`}
            aria-hidden={!activePoint}
          >
            {activePoint ? (
              <>
                {formatFullBucket(activePoint.point.bucket, granularity)}:{' '}
                <span className="font-sans tabular-nums font-bold">{activePoint.point.total.toLocaleString()}</span> {unitLabel}
              </>
            ) : (
              <span>&nbsp;</span>
            )}
          </div>
        </div>
      </div>

      {/* SVG Line / Area Graph (overflow-hidden và w-full để biểu đồ luôn vừa khít, không bao giờ xuất hiện thanh cuộn ngang gây lệch sang phải khi click) */}
      <div className="relative w-full overflow-hidden rounded-base border border-border-default bg-neutral-primary-soft/40 p-2">
        <svg aria-hidden="true"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-56 w-full select-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Grid lines (horizontal) */}
          <line
            x1={paddingLeft}
            y1={paddingTop}
            x2={svgWidth - paddingRight}
            y2={paddingTop}
            stroke="currentColor"
            className="text-border-default/40"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={paddingLeft - 8}
            y={paddingTop + 4}
            textAnchor="end"
            style={{ fill: 'var(--body-subtle)' }} className="text-xs font-sans tabular-nums"
          >
            {formatAxisValue ? formatAxisValue(maximum) : maximum}
          </text>

          <line
            x1={paddingLeft}
            y1={paddingTop + chartHeight / 2}
            x2={svgWidth - paddingRight}
            y2={paddingTop + chartHeight / 2}
            stroke="currentColor"
            className="text-border-default/40"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={paddingLeft - 8}
            y={paddingTop + chartHeight / 2 + 4}
            textAnchor="end"
            style={{ fill: 'var(--body-subtle)' }} className="text-xs font-sans tabular-nums"
          >
            {formatAxisValue ? formatAxisValue(Math.round(maximum / 2)) : Math.round(maximum / 2)}
          </text>

          <line
            x1={paddingLeft}
            y1={bottomY}
            x2={svgWidth - paddingRight}
            y2={bottomY}
            stroke="currentColor"
            className="text-border-default"
            strokeWidth="1"
          />
          <text
            x={paddingLeft - 8}
            y={bottomY + 4}
            textAnchor="end"
            style={{ fill: 'var(--body-subtle)' }} className="text-xs font-sans tabular-nums"
          >
            0
          </text>

          {/* Single point column pillar representation */}
          {coords.length === 1 && (
            <g>
              <rect
                x={coords[0].x - 24}
                y={coords[0].y}
                width={48}
                height={Math.max(2, bottomY - coords[0].y)}
                rx={4}
                style={{ fill: 'var(--brand)' }}
                fillOpacity={0.18}
              />
              <line
                x1={coords[0].x}
                y1={bottomY}
                x2={coords[0].x}
                y2={coords[0].y}
                style={{ stroke: 'var(--brand)' }}
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Area fill under curve */}
          {areaD && (
            <path
              d={areaD}
              fill={`url(#${gradientId})`}
            />
          )}

          {/* Line stroke representing up & down movement */}
          <path
            d={lineD}
            fill="none"
            style={{ stroke: 'var(--brand)' }}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active point vertical guideline */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={paddingTop}
              x2={activePoint.x}
              y2={bottomY}
              stroke="currentColor"
              className="text-brand"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
          )}

          {/* Data point circles on the line */}
          {coords.map((c, i) => {
            const isHovered = hoveredIndex === i;
            const isPeak = c.point.total === rawMax && rawMax > 0;

            return (
              <g key={c.point.bucket}>
                {isPeak && !isHovered && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="7"
                    style={{ fill: 'var(--brand)' }} fillOpacity={0.2} className="animate-pulse"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 6 : coords.length > 30 ? 2.5 : 4}
                  style={{ fill: isHovered || isPeak ? 'var(--brand)' : 'var(--neutral-primary-soft)', stroke: isHovered || isPeak ? 'var(--neutral-primary-soft)' : 'var(--brand)' }}
                  strokeWidth={2} className="transition-colors duration-150"
                />
              </g>
            );
          })}

          {/* X Axis Time Labels */}
          {coords.map((c, i) => {
            const showLabel = i === 0 || i === coords.length - 1 || i % step === 0;
            if (!showLabel) return null;

            return (
              <text
                key={`label-${c.point.bucket}`}
                x={c.x}
                y={bottomY + 20}
                textAnchor="middle"
                style={{ fill: 'var(--body-subtle)' }} className="text-xs font-sans tabular-nums"
              >
                {formatBucketLabel(c.point.bucket, granularity)}
              </text>
            );
          })}
        </svg>

        {/* Accessible overlay nodes for screen readers and tooltips (maintains test compatibility) */}
        <div
          className="absolute inset-0 flex items-end justify-between pointer-events-none"
          aria-label={ariaLabel}
        >
          {coords.map((c, i) => (
            <div
              key={c.point.bucket}
              tabIndex={0}
              role="button"
              aria-label={`${formatFullBucket(c.point.bucket, granularity)}: ${c.point.total} ${unitLabel}`}
              className="pointer-events-auto flex-1 h-full cursor-pointer group relative flex flex-col justify-end items-center focus:outline-none"
              title={`${c.point.bucket}: ${c.point.total}`}
              onMouseDown={(e) => {
                // Ngăn chặn trình duyệt tự động scroll ngang (focus scroll) khi nhấn vào điểm
                e.preventDefault();
              }}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              onFocus={() => setHoveredIndex(i)}
              onBlur={() => setHoveredIndex(null)}
            >
              {/* Invisible touch/mouse target spanning full height */}
              <div className="w-full h-full opacity-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
