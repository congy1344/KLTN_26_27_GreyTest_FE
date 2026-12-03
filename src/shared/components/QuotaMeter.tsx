import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useUserQuota } from '../../features/auth/hooks/useAuth';
import { useLanguage } from '../i18n/language';
import { Tag } from './Tag';
import { UpgradeToProModal } from './UpgradeToProModal';

// Quota dates describe calendar days, independent of the browser's UTC offset.
function quotaDate(value: string) {
  const [year, month, day] = (value ?? '').slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function QuotaMeter() {
  const { data: quota, isLoading, error } = useUserQuota();
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();

  const clearHoverTimeout = () => {
    if (hoverTimeout.current) {
      clearTimeout(hoverTimeout.current);
      hoverTimeout.current = null;
    }
  };

  const close = () => {
    clearHoverTimeout();
    setOpen(false);
    trigger.current?.focus();
  };

  const handleMouseEnter = () => {
    clearHoverTimeout();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearHoverTimeout();
    hoverTimeout.current = setTimeout(() => {
      if (root.current?.contains(document.activeElement)) {
        return;
      }
      setOpen(false);
    }, 200);
  };

  useEffect(() => {
    return () => {
      clearHoverTimeout();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (isLoading) return <span role="status" aria-label={t('Đang tải hạn mức AI', 'Loading AI quota')} className="h-[38px] w-[180px] animate-pulse rounded-control bg-neutral-secondary" />;
  if (error || !quota) return null;

  const unlimited = quota.limit === null;
  const remaining = quota.remaining ?? (quota.limit === null ? null : Math.max(0, quota.limit - quota.used));
  const exhausted = quota.exceeded || remaining === 0;
  const ratio = unlimited ? 0 : quota.limit! > 0 ? Math.min(1, Math.max(0, quota.used / quota.limit!)) : 1;
  const tone = exhausted ? 'bg-danger' : ratio >= 0.8 ? 'bg-warning' : 'bg-brand';
  const label = unlimited ? t('Hạn mức AI: không giới hạn', 'AI quota: unlimited')
    : t(`Hạn mức AI: còn ${remaining} trên ${quota.limit} lượt`, `AI quota: ${remaining} of ${quota.limit} credits remaining`);
  const reset = quotaDate(quota.resetDate);
  const periodEnd = new Date(reset); periodEnd.setDate(periodEnd.getDate() - 1);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((Date.UTC(reset.getFullYear(), reset.getMonth(), reset.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86_400_000);
  const format = (date: Date) => Number.isNaN(date.getTime()) ? t('Chưa có dữ liệu', 'Unavailable') : date.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const bar = (mini: boolean) => <span aria-hidden="true" className={`overflow-hidden rounded-full bg-neutral-tertiary ${mini ? 'hidden sm:block h-[6px] w-[72px]' : 'block h-2 w-full'}`}><span className={`block h-full rounded-full ${tone}`} style={{ width: `${ratio * 100}%` }} /></span>;

  return <div ref={root} className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
    <button type="button" ref={trigger} onClick={() => { clearHoverTimeout(); open ? close() : setOpen(true); }} aria-label={label} aria-expanded={open} aria-controls={open ? panelId : undefined}
      className="flex h-[38px] items-center gap-1.5 sm:gap-2.5 rounded-control border border-border-default bg-neutral-primary-soft px-2.5 sm:px-3 text-sm text-body hover:border-border-default-strong">
      <Zap size={14} aria-hidden="true" />
      {!unlimited && bar(true)}
      <span className="font-mono text-xs font-medium text-heading">{unlimited ? t('Không giới hạn', 'Unlimited') : `${remaining}/${quota.limit}`}</span>
    </button>
    {open && <section id={panelId} aria-label={t('Hạn mức gọi AI', 'AI usage quota')} className="quota-popover z-50 before:absolute before:-top-3 before:left-0 before:right-0 before:h-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-heading">{t('Hạn mức gọi AI', 'AI usage quota')}</h2>
        <Tag>{quota.tier}</Tag>
      </div>
      <p className="mb-2 mt-4 font-display text-[28px] font-bold text-heading">{unlimited ? t('Không giới hạn', 'Unlimited') : remaining}{!unlimited && <span className="ml-2 font-sans text-sm font-normal text-body-subtle">{t('lượt còn lại', 'credits remaining')}</span>}</p>
      {!unlimited && bar(false)}
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
        <dt className="text-body-subtle">{t('Đã dùng', 'Used')}</dt><dd className="text-right font-mono text-heading">{quota.used}{!unlimited && ` / ${quota.limit}`}</dd>
        <dt className="text-body-subtle">{t('Kỳ hiện tại', 'Current period')}</dt><dd className="text-right text-heading">{format(quotaDate(quota.periodStart))} {t('đến', 'to')} {format(periodEnd)}</dd>
        {days >= 0 && <><dt className="text-body-subtle">{quota.tier === 'FREE' ? t('Làm mới', 'Resets') : t('Hết hạn', 'Expires')}</dt><dd className="text-right text-heading">{format(reset)}<br /><span>{t(`sau ${days} ngày`, `in ${days} days`)}</span></dd></>}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/settings?tab=subscription" onClick={close} className="btn btn-secondary flex-1 text-xs">{t('Xem chi tiết', 'View details')}</Link>
        {quota.tier !== 'PRO' && <button type="button" onClick={() => { close(); setUpgrade(true); }} className="btn btn-brand flex-1 text-xs">{t('Nâng cấp gói', 'Upgrade plan')}</button>}
      </div>
    </section>}
    {upgrade && <UpgradeToProModal open onClose={() => { setUpgrade(false); trigger.current?.focus(); }} currentTier={quota.tier} defaultTier="PRO" />}
  </div>;
}
