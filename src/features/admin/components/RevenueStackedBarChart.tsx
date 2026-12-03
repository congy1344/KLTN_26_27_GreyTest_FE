import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassCard } from '../../../shared/components/GlassCard';
import { useLanguage } from '../../../shared/i18n/language';
import type { AdminInvoice } from '../types';

export interface RevenueBucketPoint {
  bucket: string;
  plusAmount: number;
  proAmount: number;
  total: number;
}

interface RevenueStackedBarChartProps {
  points: RevenueBucketPoint[];
  granularity?: 'day' | 'month' | 'year';
  ariaLabel?: string;
}

function parseSafeDate(dateStr: string): Date {
  const normalized = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
  return new Date(normalized);
}

function formatBucketKey(d: Date, granularity: 'day' | 'month' | 'year'): string {
  const yr = d.getFullYear();
  if (granularity === 'year') return `${yr}`;
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  if (granularity === 'month') return `${yr}-${mo}`;
  return `${yr}-${mo}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Gom nhóm doanh thu giao dịch SUCCESS theo Ngày / Tháng / Năm và tách riêng 2 gói PLUS vs PRO (có bù mốc 0đ).
 */
export function buildRevenueTimeline(
  invoices: AdminInvoice[],
  granularity: 'day' | 'month' | 'year' = 'day',
  fromStr?: string,
  toStr?: string,
  days = 30,
): RevenueBucketPoint[] {
  const paid = (invoices ?? []).filter((inv) => inv.status === 'SUCCESS' && inv.createdAt);
  if (paid.length === 0) return [];

  const [normFrom, normTo] =
    fromStr && toStr && fromStr > toStr ? [toStr, fromStr] : [fromStr, toStr];

  const now = new Date();
  let end = normTo ? new Date(`${normTo}T23:59:59.999`) : new Date(now);
  if (Number.isNaN(end.getTime())) end = new Date(now);

  let start: Date;
  if (normFrom) {
    start = parseSafeDate(normFrom);
    if (Number.isNaN(start.getTime())) start = new Date(now);
  } else {
    start = new Date(normTo ? end : now);
    if (granularity === 'year') {
      start.setFullYear(start.getFullYear() - 4, 0, 1);
      start.setHours(0, 0, 0, 0);
    } else if (granularity === 'month') {
      start.setMonth(start.getMonth() - 11, 1);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setDate(start.getDate() - (days - 1));
      start.setHours(0, 0, 0, 0);
    }
  }

  const bucketMap = new Map<string, { plusAmount: number; proAmount: number }>();
  let matchedCount = 0;

  for (const inv of paid) {
    const ts = new Date(inv.createdAt);
    if (Number.isNaN(ts.getTime()) || ts < start || ts > end) continue;
    matchedCount++;
    const key = formatBucketKey(ts, granularity);
    const current = bucketMap.get(key) ?? { plusAmount: 0, proAmount: 0 };
    if (inv.tier === 'PLUS') {
      current.plusAmount += inv.amount || 0;
    } else {
      current.proAmount += inv.amount || 0;
    }
    bucketMap.set(key, current);
  }

  if (matchedCount === 0) return [];

  const result: RevenueBucketPoint[] = [];
  const cursor = new Date(start);

  if (granularity === 'year') {
    cursor.setMonth(0, 1);
    const endYear = end.getFullYear();
    while (cursor.getFullYear() <= endYear) {
      const key = formatBucketKey(cursor, 'year');
      const val = bucketMap.get(key) ?? { plusAmount: 0, proAmount: 0 };
      result.push({
        bucket: `${key}-01-01T00:00:00`,
        plusAmount: val.plusAmount,
        proAmount: val.proAmount,
        total: val.plusAmount + val.proAmount,
      });
      cursor.setFullYear(cursor.getFullYear() + 1);
    }
  } else if (granularity === 'month') {
    cursor.setDate(1);
    const endYearMonth = end.getFullYear() * 12 + end.getMonth();
    while (cursor.getFullYear() * 12 + cursor.getMonth() <= endYearMonth) {
      const key = formatBucketKey(cursor, 'month');
      const val = bucketMap.get(key) ?? { plusAmount: 0, proAmount: 0 };
      result.push({
        bucket: `${key}-01T00:00:00`,
        plusAmount: val.plusAmount,
        proAmount: val.proAmount,
        total: val.plusAmount + val.proAmount,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    const endDayTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
    while (new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()).getTime() <= endDayTime) {
      const key = formatBucketKey(cursor, 'day');
      const val = bucketMap.get(key) ?? { plusAmount: 0, proAmount: 0 };
      result.push({
        bucket: `${key}T00:00:00`,
        plusAmount: val.plusAmount,
        proAmount: val.proAmount,
        total: val.plusAmount + val.proAmount,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return result;
}

function formatAxisLabel(bucket: string, granularity: 'day' | 'month' | 'year'): string {
  const d = parseSafeDate(bucket);
  if (Number.isNaN(d.getTime())) return bucket;
  if (granularity === 'year') return String(d.getFullYear());
  if (granularity === 'month') {
    return `T${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
  }
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function formatFullBucket(bucket: string, granularity: 'day' | 'month' | 'year', language: 'vi' | 'en'): string {
  const d = parseSafeDate(bucket);
  if (Number.isNaN(d.getTime())) return bucket;
  if (granularity === 'year') return language === 'vi' ? `Năm ${d.getFullYear()}` : `Year ${d.getFullYear()}`;
  if (granularity === 'month') {
    return language === 'vi'
      ? `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`
      : `${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
  }
  return d.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatCompactVnd(val: number): string {
  if (val <= 0) return '0';
  if (val >= 1_000_000) {
    const m = Math.round((val / 1_000_000) * 10) / 10;
    return `${m}tr`;
  }
  if (val >= 1_000) {
    return `${Math.round(val / 1_000)}k`;
  }
  return String(val);
}

/**
 * Biểu đồ cột chồng 2 màu (Stacked Bar Chart) đối chiếu doanh thu gói PLUS (tím) và PRO (vàng) theo Ngày / Tháng / Năm.
 */
export function RevenueStackedBarChart({
  points,
  granularity = 'day',
  ariaLabel,
}: RevenueStackedBarChartProps) {
  const { language, t } = useLanguage();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!points || points.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-base border border-dashed border-border-default bg-neutral-primary-soft/50">
        <p className="text-center text-xs text-body-subtle">
          {t('Chưa có dữ liệu doanh thu trong khoảng thời gian này.', 'No revenue data in this period.')}
        </p>
      </div>
    );
  }

  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const fmtVnd = (n: number) => `${n.toLocaleString(locale)} đ`;

  const totalPlus = points.reduce((sum, p) => sum + p.plusAmount, 0);
  const totalPro = points.reduce((sum, p) => sum + p.proAmount, 0);
  const grandTotal = totalPlus + totalPro;
  const plusShare = grandTotal > 0 ? Math.round((totalPlus / grandTotal) * 100) : 0;
  const proShare = grandTotal > 0 ? 100 - plusShare : 0;

  const rawMax = Math.max(...points.map((p) => p.total), 0);
  // Làm tròn trần trục Y đẹp mắt theo bội số 10.000đ để vạch chia giữa chẵn số
  const paddedMax = rawMax <= 0 ? 100_000 : Math.ceil((rawMax * 1.15) / 10_000) * 10_000;
  const midVal = Math.round(paddedMax / 2);

  // Hiển thị toàn bộ nhãn khi <= 12 cột (12 tháng / 5 năm); khi 30 ngày thì giãn bước để không đè chữ
  const labelStep = points.length <= 12 ? 1 : Math.ceil(points.length / 10);
  const activePoint = hoveredIndex !== null && points[hoveredIndex] ? points[hoveredIndex] : null;

  return (
    <div className="space-y-3">
      {/* Thanh chú giải 2 màu gói PLUS / PRO & chi tiết cột đang trỏ chuột */}
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between text-xs min-h-[52px] sm:min-h-[28px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-subtle">
          <span className="font-medium">
            {t('Tổng kỳ:', 'Period total:')}{' '}
            <strong className="font-sans font-bold tabular-nums text-heading">{fmtVnd(grandTotal)}</strong>
          </span>

          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[3px] shrink-0"
              style={{ background: 'var(--brand)' }}
            />
            <span>
              PLUS:{' '}
              <strong className="font-sans font-bold tabular-nums text-heading">{fmtVnd(totalPlus)}</strong>{' '}
              <span className="text-[11px] text-body-subtle">({plusShare}%)</span>
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[3px] shrink-0"
              style={{ background: 'var(--tier-pro)' }}
            />
            <span>
              PRO:{' '}
              <strong className="font-sans font-bold tabular-nums text-heading">{fmtVnd(totalPro)}</strong>{' '}
              <span className="text-[11px] text-body-subtle">({proShare}%)</span>
            </span>
          </span>
        </div>

        <div className="flex min-h-[24px] min-w-0 flex-1 items-center justify-start sm:justify-end">
          <div
            aria-hidden={!activePoint}
            className={`max-w-full truncate whitespace-nowrap rounded-control border border-border-default bg-neutral-secondary-soft px-2.5 py-0.5 text-xs font-medium text-heading transition-opacity duration-150 ${
              activePoint ? 'opacity-100' : 'pointer-events-none select-none opacity-0'
            }`}
          >
            {activePoint ? (
              <>
                <span className="font-semibold">
                  {formatFullBucket(activePoint.bucket, granularity, language)}:
                </span>{' '}
                <strong className="font-sans font-bold tabular-nums">{fmtVnd(activePoint.total)}</strong>
                {' · '}
                <span style={{ color: 'var(--brand)' }} className="font-semibold tabular-nums">
                  PLUS {fmtVnd(activePoint.plusAmount)}
                </span>
                {' · '}
                <span style={{ color: 'var(--tier-pro)' }} className="font-semibold tabular-nums">
                  PRO {fmtVnd(activePoint.proAmount)}
                </span>
              </>
            ) : (
              <span>&nbsp;</span>
            )}
          </div>
        </div>
      </div>

      {/* Khung biểu đồ cột chồng 2 màu (căn tâm cột và nhãn trục X tuyệt đối bằng CSS Grid) */}
      <div
        aria-label={ariaLabel ?? t('Biểu đồ xu hướng doanh thu', 'Revenue trend chart')}
        className="rounded-base border border-border-default bg-neutral-primary-soft/40 px-3 pb-3.5 pt-4 sm:px-4"
      >
        <div className="flex gap-2 sm:gap-3">
          {/* Trục Y bên trái */}
          <div
            aria-hidden="true"
            className="flex h-48 w-10 shrink-0 flex-col justify-between text-right font-sans text-[11px] tabular-nums text-body-subtle"
          >
            <span className="-mt-1.5">{formatCompactVnd(paddedMax)}</span>
            <span>{formatCompactVnd(midVal)}</span>
            <span className="-mb-1">0</span>
          </div>

          {/* Vùng vẽ các cột chồng + trục X dùng chung hệ cột */}
          <div className="min-w-0 flex-1 pr-2 pl-1 sm:px-2">
            <div className="relative h-48 w-full">
              {/* 3 đường lưới ngang (100%, 50%, 0%) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border-default/60"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-border-default/60"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 border-b border-border-default"
              />

              <div
                style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}
                className="relative z-10 grid h-full items-end gap-1 sm:gap-1.5"
              >
                {points.map((pt, idx) => {
                  const isHovered = hoveredIndex === idx;
                  const totalHeightPct = pt.total > 0 ? Math.max(4, (pt.total / paddedMax) * 100) : 0;
                  const proPctOfBar = pt.total > 0 ? (pt.proAmount / pt.total) * 100 : 0;
                  const plusPctOfBar = pt.total > 0 ? (pt.plusAmount / pt.total) * 100 : 0;
                  const hasBoth = pt.plusAmount > 0 && pt.proAmount > 0;
                  const bucketTitle = formatFullBucket(pt.bucket, granularity, language);

                  return (
                    <button
                      key={pt.bucket}
                      type="button"
                      aria-label={`${bucketTitle}: ${fmtVnd(pt.total)} (PLUS: ${fmtVnd(pt.plusAmount)}, PRO: ${fmtVnd(pt.proAmount)})`}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onFocus={() => setHoveredIndex(idx)}
                      onBlur={() => setHoveredIndex(null)}
                      className={`group flex h-full w-full min-w-0 cursor-pointer flex-col items-center justify-end rounded-t-sm px-0.5 transition-colors focus:outline-none ${
                        isHovered ? 'bg-neutral-secondary-soft/75' : 'hover:bg-neutral-secondary-soft/50'
                      }`}
                    >
                      {pt.total > 0 ? (
                        <span
                          style={{ height: `${totalHeightPct}%` }}
                          className={`flex w-full max-w-[32px] flex-col overflow-hidden rounded-t-[5px] transition-all duration-200 ${
                            hasBoth ? 'gap-[1px]' : ''
                          } ${isHovered ? 'brightness-105 shadow-sm' : ''}`}
                        >
                          {pt.proAmount > 0 && (
                            <span
                              data-tier-segment="PRO"
                              style={{ height: `${proPctOfBar}%`, background: 'var(--tier-pro)' }}
                              className="block w-full min-h-[3px]"
                            />
                          )}
                          {pt.plusAmount > 0 && (
                            <span
                              data-tier-segment="PLUS"
                              style={{ height: `${plusPctOfBar}%`, background: 'var(--brand)' }}
                              className="block w-full min-h-[3px]"
                            />
                          )}
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="block h-[2px] w-full max-w-[18px] rounded-full bg-border-default/70"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nhãn trục X dùng cùng gridTemplateColumns & căn đúng tâm (left-1/2 -translate-x-1/2) dưới từng cột */}
            <div
              aria-hidden="true"
              style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}
              className="grid gap-1 sm:gap-1.5"
            >
              {points.map((pt, idx) => {
                // Neo từ cột cuối (mới nhất) lùi đều theo bước labelStep để khoảng cách giữa các nhãn luôn đều nhau
                const show = (points.length - 1 - idx) % labelStep === 0;
                const isHovered = hoveredIndex === idx;
                return (
                  <div key={`lbl-${pt.bucket}`} className="relative h-6 min-w-0">
                    {(show || isHovered) && (
                      <>
                        <span className="mx-auto block h-1.5 w-px bg-border-default" />
                        <span
                          className={`absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap font-sans text-[11px] tabular-nums transition-colors ${
                            isHovered ? 'z-10 rounded bg-neutral-primary-soft px-1 font-semibold text-heading' : 'text-body-subtle'
                          }`}
                        >
                          {formatAxisLabel(pt.bucket, granularity)}
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RevenueTrendSectionProps {
  invoices: AdminInvoice[];
  detailLinkTo?: string;
}

/**
 * Khối thống kê xu hướng doanh thu đầy đủ (bộ lọc Theo ngày / Theo tháng / Theo năm + khoảng ngày + biểu đồ cột 2 màu PLUS/PRO).
 */
export function RevenueTrendSection({ invoices, detailLinkTo }: RevenueTrendSectionProps) {
  const { language, t } = useLanguage();
  const [trendGranularity, setTrendGranularity] = useState<'day' | 'month' | 'year'>('day');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const trendDays = trendGranularity === 'year' ? 1825 : trendGranularity === 'month' ? 365 : 30;

  const revenueTrendPoints = useMemo(
    () =>
      buildRevenueTimeline(
        invoices,
        trendGranularity,
        dateFrom || undefined,
        dateTo || undefined,
        trendDays,
      ),
    [invoices, trendGranularity, dateFrom, dateTo, trendDays],
  );

  const trendTitle = dateFrom && dateTo
    ? (language === 'vi' ? `Xu hướng doanh thu, ${dateFrom} đến ${dateTo}` : `Revenue Trend, ${dateFrom} to ${dateTo}`)
    : dateFrom
      ? (language === 'vi' ? `Xu hướng doanh thu, Từ ${dateFrom}` : `Revenue Trend, From ${dateFrom}`)
      : trendGranularity === 'year'
        ? (language === 'vi' ? 'Xu hướng doanh thu, 5 năm' : 'Revenue Trend, 5 Years')
        : trendGranularity === 'month'
          ? (language === 'vi' ? 'Xu hướng doanh thu, 12 tháng' : 'Revenue Trend, 12 Months')
          : (language === 'vi' ? 'Xu hướng doanh thu, 30 ngày' : 'Revenue Trend, 30 Days');

  return (
    <GlassCard>
      <div className="flex flex-col gap-3 border-b border-border-default pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-bold text-heading">{trendTitle}</h2>
            {detailLinkTo && (
              <Link
                to={detailLinkTo}
                className="inline-flex items-center gap-1 rounded-control bg-brand-softer px-2.5 py-0.5 text-xs font-semibold text-fg-brand-strong transition-colors hover:brightness-95"
              >
                <span>{t('Quản lý hóa đơn', 'Manage invoices')}</span>
                <ArrowRight size={12} aria-hidden="true" />
              </Link>
            )}
          </div>
          <p className="text-xs text-body-subtle">
            {t(
              'Tổng hợp doanh thu thực nhận từ các giao dịch VNPay thành công (SUCCESS)',
              'Aggregated revenue from successful VNPay transactions (SUCCESS)',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-base border border-border-default bg-neutral-primary p-0.5 text-xs shadow-2xs">
            <button
              type="button"
              onClick={() => { setDateFrom(''); setDateTo(''); setTrendGranularity('day'); }}
              className={`btn rounded-control px-2.5 py-1 font-medium transition-colors ${
                !dateFrom && !dateTo && trendGranularity === 'day'
                  ? 'bg-brand text-on-brand font-semibold shadow-2xs'
                  : 'text-body-subtle hover:text-heading hover:bg-neutral-secondary/50'
              }`}
            >
              {t('Theo ngày', 'Daily')}
            </button>
            <button
              type="button"
              onClick={() => { setDateFrom(''); setDateTo(''); setTrendGranularity('month'); }}
              className={`btn rounded-control px-2.5 py-1 font-medium transition-colors ${
                !dateFrom && !dateTo && trendGranularity === 'month'
                  ? 'bg-brand text-on-brand font-semibold shadow-2xs'
                  : 'text-body-subtle hover:text-heading hover:bg-neutral-secondary/50'
              }`}
            >
              {t('Theo tháng', 'Monthly')}
            </button>
            <button
              type="button"
              onClick={() => { setDateFrom(''); setDateTo(''); setTrendGranularity('year'); }}
              className={`btn rounded-control px-2.5 py-1 font-medium transition-colors ${
                !dateFrom && !dateTo && trendGranularity === 'year'
                  ? 'bg-brand text-on-brand font-semibold shadow-2xs'
                  : 'text-body-subtle hover:text-heading hover:bg-neutral-secondary/50'
              }`}
            >
              {t('Theo năm', 'Yearly')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-base border border-border-default bg-neutral-primary px-2 py-1 text-xs shadow-2xs">
            <label className="flex items-center gap-1 text-xs text-body-subtle">
              <span>{t('Từ:', 'From:')}</span>
              <input
                type="date"
                aria-label={t('Từ ngày doanh thu', 'Revenue from date')}
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => setDateFrom(e.target.value)}
                className="form-input rounded-control border border-border-default bg-neutral-secondary-soft px-1.5 py-0.5 text-xs text-heading focus:border-brand focus:outline-none"
              />
            </label>
            <span className="text-body-subtle">-</span>
            <label className="flex items-center gap-1 text-xs text-body-subtle">
              <span>{t('Đến:', 'To:')}</span>
              <input
                type="date"
                aria-label={t('Đến ngày doanh thu', 'Revenue to date')}
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => setDateTo(e.target.value)}
                className="form-input rounded-control border border-border-default bg-neutral-secondary-soft px-1.5 py-0.5 text-xs text-heading focus:border-brand focus:outline-none"
              />
            </label>
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="btn btn-ghost rounded-control ml-1 text-xs font-semibold hover:underline"
              >
                {t('Đặt lại', 'Reset')}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <RevenueStackedBarChart
          points={revenueTrendPoints}
          granularity={trendGranularity}
          ariaLabel={t('Biểu đồ xu hướng doanh thu', 'Revenue trend chart')}
        />
      </div>
    </GlassCard>
  );
}
