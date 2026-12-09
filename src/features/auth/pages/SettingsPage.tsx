import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Shield,
  Calendar,
  Clock,
  AlertTriangle,
  Zap,
  Moon,
  Sun,
  Settings as SettingsIcon,
  CreditCard,
  MessageSquare,
  Sparkles,
  HelpCircle,
  FileText,
  ShieldCheck,
  ChevronRight,
  User,
} from 'lucide-react';
import { AppShell } from '../../../shared/components/AppShell';
import { IconButton } from '../../../shared/components/IconButton';
import { Tag } from '../../../shared/components/Tag';
import { UpgradeToProModal } from '../../../shared/components/UpgradeToProModal';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { getErrorMessage } from '../../../shared/api/api-client';
import { useLanguage } from '../../../shared/i18n/language';
import { useTheme } from '../../../shared/theme/theme';
import { useCancelSubscription, useCurrentUser, useUserQuota } from '../hooks/useAuth';
import type { UserQuota, UserTier } from '../types';
import { PaymentHistory } from '../../payment/components/PaymentHistory';
import { fetchPublicTierPackages, type PublicTierPackage } from '../../payment/api/payment-api';
import { TIER_STYLE, type TierStyleKey } from '../../payment/tier-style';
import { UserFeedbackSection } from '../../feedback/components/UserFeedbackSection';

type SettingsTab = 'general' | 'subscription' | 'feedback';
type TranslateFn = (vi: string, en: string) => string;

interface TierPackageConfig {
  tier: TierStyleKey;
  title: string;
  priceText: string;
  cycleText: string;
  description: string;
  features: string[];
  isCurrent: boolean;
  isPaused: boolean;
  actionLabel: string;
}

function formatCycleText(cycle: string | undefined, t: TranslateFn) {
  const normalized = (cycle || 'MONTHLY').toUpperCase();
  if (normalized === 'WEEKLY') return t('tuần', 'week');
  if (normalized === 'YEARLY') return t('năm', 'year');
  return t('tháng', 'month');
}

function formatResetCycleText(resetCycle: string | undefined, t: TranslateFn) {
  const normalized = (resetCycle || 'WEEKLY').toUpperCase();
  if (normalized === 'DAILY') return t('hàng ngày', 'daily');
  if (normalized === 'MONTHLY') return t('hàng tháng', 'monthly');
  return t('hàng tuần', 'weekly');
}

function formatDateVN(dateStr?: string | null) {
  if (!dateStr) return null;
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${parseInt(day, 10)}/${parseInt(month, 10)}/${year}`;
  }
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? null : parsed.toLocaleDateString('vi-VN');
}

function TierName({ tier, children }: { tier: TierStyleKey; children: string }) {
  return (
    <span className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold ${TIER_STYLE[tier].tag}`}>
      {children}
    </span>
  );
}

function CurrentTierTag({ tier, t }: { tier: UserTier; t: TranslateFn }) {
  if (tier === 'PRO') {
    return (
      <Tag>
        <Zap size={12} aria-hidden="true" /> {t('Tài khoản PRO', 'PRO Account')}
      </Tag>
    );
  }
  if (tier === 'PLUS') {
    return (
      <Tag>
        <Zap size={12} aria-hidden="true" /> {t('Tài khoản PLUS', 'PLUS Account')}
      </Tag>
    );
  }
  return <Tag>{t('Tài khoản FREE', 'FREE Account')}</Tag>;
}

/**
 * Tab Cài đặt chung: Giao diện Sáng/Tối, Ngôn ngữ VI/EN và Hỗ trợ & Pháp lý.
 */
function GeneralSettingsTab({ t }: { t: TranslateFn }) {
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const legalLinks = [
    {
      to: '/help',
      icon: HelpCircle,
      title: t('Hướng dẫn & Trợ giúp', 'Guide & Help'),
      desc: t('Quy trình sử dụng GreyTest & Hỏi đáp', 'GreyTest workflow & FAQ'),
    },
    {
      to: '/terms',
      icon: FileText,
      title: t('Điều khoản sử dụng', 'Terms of Use'),
      desc: t('Phạm vi hỗ trợ & quy định hệ thống', 'Supported scope & terms'),
    },
    {
      to: '/privacy',
      icon: ShieldCheck,
      title: t('Chính sách bảo mật', 'Privacy Policy'),
      desc: t('Quyền riêng tư & bảo vệ dữ liệu', 'Privacy & data protection'),
    },
  ];

  const choiceClass = (active: boolean) =>
    `flex items-center gap-2 sm:gap-3 rounded-base border p-2.5 sm:p-3 text-left transition-colors ${
      active
        ? 'border-brand bg-brand-softer text-fg-brand-strong ring-1 ring-brand'
        : 'border-border-default bg-neutral-secondary-soft text-body hover:border-border-default-strong'
    }`;

  const iconBoxClass = (active: boolean) =>
    `flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-control ${
      active ? 'bg-brand text-on-brand' : 'bg-neutral-secondary text-body-subtle'
    }`;

  return (
    <div id="panel-general" role="tabpanel" aria-labelledby="tab-general" className="space-y-6 animate-fade-in">
      {/* Khối 1: Tùy chọn Giao diện & Ngôn ngữ */}
      <div className="rounded-base border border-border-default bg-neutral-primary-soft p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-heading font-display">
            {t('Giao diện & Ngôn ngữ', 'Appearance & Language')}
          </h2>
          <p className="mt-0.5 text-xs text-body-subtle">
            {t(
              'Tùy chỉnh chế độ hiển thị sáng/tối và ngôn ngữ hiển thị của toàn bộ hệ thống.',
              'Customize dark/light mode and system display language.'
            )}
          </p>
        </div>

        {/* Giữ cấu trúc grid-cols-1 bọc 2 nhóm grid-cols-2 để xếp chồng gọn và khớp test */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <span className="mb-2 block text-xs font-semibold text-heading">
              {t('Chế độ giao diện', 'Theme mode')}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="theme-light-btn"
                onClick={() => theme !== 'light' && toggleTheme()}
                className={choiceClass(theme === 'light')}
              >
                <div className={iconBoxClass(theme === 'light')}>
                  <Sun size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold leading-tight">{t('Giao diện Sáng', 'Light Mode')}</div>
                  <div className="text-xs text-body-subtle leading-tight">{t('Nền sáng rõ ràng', 'Clean & bright')}</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="theme-dark-btn"
                onClick={() => theme !== 'dark' && toggleTheme()}
                className={choiceClass(theme === 'dark')}
              >
                <div className={iconBoxClass(theme === 'dark')}>
                  <Moon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold leading-tight">{t('Giao diện Tối', 'Dark Mode')}</div>
                  <div className="text-xs text-body-subtle leading-tight">{t('Dịu mắt, ban đêm', 'Easy on the eyes')}</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-heading">
              {t('Ngôn ngữ hiển thị', 'Display language')}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="lang-vi-btn"
                onClick={() => setLanguage('vi')}
                className={choiceClass(language === 'vi')}
              >
                <div className={`${iconBoxClass(language === 'vi')} text-xs font-semibold`}>VI</div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold leading-tight">{t('Tiếng Việt', 'Vietnamese')}</div>
                  <div className="text-xs text-body-subtle leading-tight">{t('Mặc định', 'Default')}</div>
                </div>
              </button>

              <button
                type="button"
                data-testid="lang-en-btn"
                onClick={() => setLanguage('en')}
                className={choiceClass(language === 'en')}
              >
                <div className={`${iconBoxClass(language === 'en')} text-xs font-semibold`}>EN</div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold leading-tight">English</div>
                  <div className="text-xs text-body-subtle leading-tight">International</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Khối 2: Hỗ trợ & Pháp lý */}
      <div className="rounded-base border border-border-default bg-neutral-primary-soft p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-heading font-display">
            {t('Hỗ trợ & Pháp lý', 'Support & Legal')}
          </h2>
          <p className="mt-0.5 text-xs text-body-subtle">
            {t(
              'Xem tài liệu hướng dẫn sử dụng, điều khoản và chính sách bảo mật của hệ thống.',
              'View the user guide, terms of use, and privacy policy.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 items-stretch">
          {legalLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex h-full items-center justify-between gap-3 rounded-base border border-border-default bg-neutral-secondary-soft p-3 text-left transition-colors hover:border-border-default-strong hover:text-heading"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-neutral-secondary text-body-subtle">
                    <Icon size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-heading leading-snug">{item.title}</div>
                    <div className="mt-0.5 text-xs text-body-subtle line-clamp-2">{item.desc}</div>
                  </div>
                </div>
                <ChevronRight size={15} className="shrink-0 text-body-subtle" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Thẻ hiển thị hạn mức AI và thông tin chu kỳ gói hiện tại.
 */
function QuotaUsageCard({ tier, quota, t }: { tier: UserTier; quota?: UserQuota; t: TranslateFn }) {
  const isCurrentFree = tier === 'FREE';
  const unlimited = quota?.limit === null;
  const quotaLimit = quota?.limit ?? 0;
  const remaining = quota?.remaining ?? (quota ? Math.max(0, quotaLimit - quota.used) : 0);
  // Khi limit === 0 nhưng đã dùng lượt hoặc exceeded, hiển thị 100% (danger) đồng bộ với QuotaMeter
  const usedPercent = !quota
    ? 0
    : quotaLimit > 0
      ? Math.min(100, Math.round((quota.used / quotaLimit) * 100))
      : quota.used > 0 || quota.exceeded
        ? 100
        : 0;

  const formattedPeriodStart = formatDateVN(quota?.periodStart);
  const formattedResetDate = formatDateVN(quota?.resetDate);
  const progressBarTone =
    usedPercent >= 90 ? 'bg-danger' : usedPercent >= 70 ? 'bg-warning' : 'bg-brand';

  return (
    <div className="rounded-base border border-border-default bg-neutral-primary-soft p-5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-heading font-display">
            {t('Hạn mức sử dụng', 'Usage quota')}
          </h2>
          <CurrentTierTag tier={tier} t={t} />
        </div>

        {quota && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-body-subtle">
            <span className="flex items-center gap-1">
              <Shield size={13} className="shrink-0 text-fg-brand" />
              <span>{t('Thời hạn gói:', 'Plan validity:')}</span>
              <strong className="font-semibold text-heading">
                {isCurrentFree
                  ? t('Vĩnh viễn (Miễn phí)', 'Permanent (Free)')
                  : t('Theo chu kỳ đăng ký (cần gia hạn khi hết hạn)', 'Fixed term (renewal required on expiry)')}
              </strong>
            </span>
            {formattedPeriodStart && (
              <span className="flex items-center gap-1">
                <Calendar size={13} className="shrink-0 text-body-subtle" />
                <span>{isCurrentFree ? t('Bắt đầu chu kỳ:', 'Cycle started:') : t('Ngày đăng ký:', 'Subscribed on:')}</span>
                <strong className="font-semibold text-heading">{formattedPeriodStart}</strong>
              </span>
            )}
            {formattedResetDate && (
              <span className="flex items-center gap-1">
                <Clock size={13} className="shrink-0 text-fg-brand" />
                <span>{isCurrentFree ? t('Làm mới hạn mức:', 'Quota resets on:') : t('Ngày hết hạn:', 'Expires on:')}</span>
                <strong className="font-semibold text-heading">{formattedResetDate}</strong>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Khi limit === null (không giới hạn), chỉ hiện lượt đã dùng + nhãn Không giới hạn, không render progress bar hay ký tự '/' */}
      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-heading">
            {unlimited ? t('Đã dùng', 'Used') : t('Đã sử dụng:', 'Used:')}{' '}
            <strong className="font-semibold text-fg-brand">{quota?.used ?? '—'}</strong>
            {!unlimited && <> / {quota?.limit ?? '—'}</>} {t('lượt', 'credits')}
          </span>
          <span className="font-semibold text-heading">
            {unlimited ? t('Không giới hạn', 'Unlimited') : `${usedPercent}%`}
          </span>
        </div>

        {!unlimited && (
          <>
            <div className="h-2 w-full overflow-hidden rounded-base bg-neutral-secondary">
              <div
                className={`h-full rounded-base transition-colors duration-500 ${progressBarTone}`}
                style={{ width: `${usedPercent}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-body-subtle">
              <span>
                {t('Còn lại:', 'Remaining:')}{' '}
                <strong className="font-medium text-heading">{remaining}</strong> {t('lượt', 'credits')}
              </span>
              {quota?.exceeded && (
                <span className="flex items-center gap-1 font-medium text-fg-danger-strong">
                  <AlertTriangle size={12} /> {t('Đã hết hạn mức chu kỳ này', 'Quota exceeded for this cycle')}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Thẻ hiển thị một gói dịch vụ (FREE, PLUS hoặc PRO) dùng chung để tránh lặp JSX.
 */
function TierPackageCard({
  config,
  onSelectTier,
  onDowngradeToFree,
  t,
}: {
  config: TierPackageConfig;
  onSelectTier: (targetTier: 'PLUS' | 'PRO') => void;
  onDowngradeToFree: () => void;
  t: TranslateFn;
}) {
  const { tier, title, priceText, cycleText, description, features, isCurrent, isPaused, actionLabel } = config;
  const showRecommended = tier === 'PRO' && !isCurrent;

  return (
    <div
      data-tier={tier}
      data-current={isCurrent}
      className="tier-card flex flex-col justify-between rounded-base p-5"
    >
      <div>
        {/* Đặt badge trạng thái chung hàng flex đầu thẻ để tránh đè chữ ở mọi viewport */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TierName tier={tier}>{title}</TierName>
          {isCurrent ? (
            <Tag variant="status" tone="success" icon={Check}>
              {t('Đang kích hoạt', 'Active')}
            </Tag>
          ) : showRecommended ? (
            <Tag variant="status" tone="warning" icon={Sparkles}>
              {t('Khuyên dùng', 'Recommended')}
            </Tag>
          ) : null}
        </div>

        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-[22px] font-semibold text-heading">{priceText}</span>
          <span className="text-xs text-body-subtle">/{cycleText}</span>
        </div>

        {isPaused && isCurrent && (
          <div
            data-testid="paused-tier-notice"
            className="mt-2 inline-flex max-w-full items-start gap-1.5 rounded-control bg-warning-soft px-2.5 py-1 font-sans text-xs font-semibold text-fg-warning whitespace-normal"
          >
            <Clock size={13} strokeWidth={2.2} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span className="min-w-0">
              {tier === 'FREE'
                ? t('Đang tạm dừng áp dụng cho người dùng mới', 'Paused for new users')
                : t('Gói này đang tạm dừng đăng ký mới/gia hạn', 'Package currently paused')}
            </span>
          </div>
        )}

        <p className="mt-2 text-xs text-body-subtle">{description}</p>

        <ul className="mt-4 space-y-2 text-xs text-body">
          {features.map((feat, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Check size={14} className={`${TIER_STYLE[tier].check} mt-0.5 shrink-0`} />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 border-t border-border-default-subtle pt-4">
        {tier === 'FREE' ? (
          isCurrent ? (
            <button disabled className="btn w-full cursor-default bg-neutral-secondary text-xs text-body-subtle">
              {t('Gói hiện tại', 'Current plan')}
            </button>
          ) : (
            <button type="button" onClick={onDowngradeToFree} className="btn btn-secondary w-full text-xs">
              {actionLabel}
            </button>
          )
        ) : isCurrent ? (
          isPaused ? (
            <button disabled className="btn w-full cursor-default bg-neutral-secondary text-xs text-body-subtle">
              {t('Gói hiện tại', 'Current plan')}
            </button>
          ) : (
            <button type="button" onClick={() => onSelectTier(tier)} className="btn btn-secondary w-full text-xs">
              {actionLabel}
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={() => onSelectTier(tier)}
            disabled={isPaused}
            className="btn btn-tier w-full text-xs font-semibold"
          >
            {isPaused ? t('Tạm dừng đăng ký', 'Paused') : actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Tab Gói dịch vụ & Hóa đơn: Hạn mức sử dụng, Bảng giá 3 gói, và Lịch sử thanh toán.
 */
function SubscriptionTab({
  userId,
  tier,
  quota,
  publicPackages,
  cancelError,
  cancelSuccess,
  isCancelling,
  onOpenUpgradeModal,
  onOpenCancelDialog,
  t,
}: {
  userId: number;
  tier: UserTier;
  quota?: UserQuota;
  publicPackages?: PublicTierPackage[];
  cancelError: unknown;
  cancelSuccess: boolean;
  isCancelling: boolean;
  onOpenUpgradeModal: (targetTier: 'PLUS' | 'PRO') => void;
  onOpenCancelDialog: () => void;
  t: TranslateFn;
}) {
  const isPro = tier === 'PRO';
  const isPlus = tier === 'PLUS';
  const isCurrentFree = tier === 'FREE';
  const isCurrentPlus = tier === 'PLUS';
  const isCurrentPro = tier === 'PRO';

  const hasPackages = Boolean(publicPackages && Array.isArray(publicPackages));
  const freePkg = publicPackages?.find((p) => p.code.toUpperCase() === 'FREE');
  const plusPkg = publicPackages?.find((p) => p.code.toUpperCase() === 'PLUS');
  const proPkg = publicPackages?.find((p) => p.code.toUpperCase() === 'PRO');

  // Kiểm tra gói nào đang bị admin tạm dừng (ẩn khỏi trang public trừ khi user đang dùng gói đó)
  const isFreePaused = hasPackages && !freePkg;
  const isPlusPaused = hasPackages && !plusPkg;
  const isProPaused = hasPackages && !proPkg;

  const packageCards: TierPackageConfig[] = [];

  if (!hasPackages || Boolean(freePkg) || isCurrentFree) {
    packageCards.push({
      tier: 'FREE',
      title: t('Gói miễn phí', 'Free Tier'),
      priceText: '0đ',
      cycleText: formatCycleText(freePkg?.cycle, t),
      description:
        freePkg?.description || t('Dành cho sinh viên và dự án thử nghiệm cơ bản', 'For students and basic experimental projects'),
      features:
        freePkg?.features && freePkg.features.length > 0
          ? freePkg.features
          : [
              freePkg ? t(`${freePkg.quotaLimit} lượt gọi AI`, `${freePkg.quotaLimit} AI credits`) : t('Chưa có hạn mức', 'Quota unavailable'),
              freePkg ? t(`Sinh tối đa ${freePkg.batchConcurrency} batch đồng thời`, `Max ${freePkg.batchConcurrency} concurrent batches`) : t('Chưa có dữ liệu', 'Data unavailable'),
              t('Sinh Test Plan & Test Case cơ bản', 'Basic Test Plan & Test Cases'),
            ],
      isCurrent: isCurrentFree,
      isPaused: isFreePaused,
      actionLabel: t('Chuyển về Free', 'Downgrade to Free'),
    });
  }

  if (!hasPackages || Boolean(plusPkg) || isCurrentPlus) {
    packageCards.push({
      tier: 'PLUS',
      title: t('Gói tiêu chuẩn (PLUS)', 'Standard (PLUS)'),
      priceText: plusPkg ? `${plusPkg.price.toLocaleString('vi-VN')}đ` : '—',
      cycleText: formatCycleText(plusPkg?.cycle ?? 'MONTHLY', t),
      description:
        plusPkg?.description || t('Dành cho nhóm phát triển mở rộng / dự án sprint nước rút', 'For scaling dev teams / sprint projects'),
      features:
        plusPkg?.features && plusPkg.features.length > 0
          ? plusPkg.features
          : [
              plusPkg
                ? t(`${plusPkg.quotaLimit} lượt gọi AI (hồi lại ${formatResetCycleText(plusPkg.resetCycle, t)})`, `${plusPkg.quotaLimit} AI credits (resets ${formatResetCycleText(plusPkg.resetCycle, t)})`)
                : t('Chưa có hạn mức', 'Quota unavailable'),
              plusPkg ? t(`Sinh tối đa ${plusPkg.batchConcurrency} batch đồng thời`, `Max ${plusPkg.batchConcurrency} concurrent batches`) : t('Chưa có dữ liệu', 'Data unavailable'),
              t('Độ ưu tiên xử lý cao hơn gói Free', 'Higher priority queue than Free'),
            ],
      isCurrent: isCurrentPlus,
      isPaused: isPlusPaused,
      actionLabel: isCurrentPlus ? t('Gia hạn thêm gói PLUS', 'Renew PLUS plan') : t('Nâng cấp PLUS', 'Upgrade PLUS'),
    });
  }

  if (!hasPackages || Boolean(proPkg) || isCurrentPro) {
    packageCards.push({
      tier: 'PRO',
      title: t('Gói chuyên nghiệp (PRO)', 'Professional (PRO)'),
      priceText: proPkg ? `${proPkg.price.toLocaleString('vi-VN')}đ` : '—',
      cycleText: formatCycleText(proPkg?.cycle ?? 'MONTHLY', t),
      description:
        proPkg?.description || t('Toàn bộ tính năng phân tích sâu & JaCoCo Refinement', 'Full deep analysis & JaCoCo refinement features'),
      features:
        proPkg?.features && proPkg.features.length > 0
          ? proPkg.features
          : [
              proPkg
                ? t(`${proPkg.quotaLimit} lượt gọi AI (hồi lại ${formatResetCycleText(proPkg.resetCycle, t)})`, `${proPkg.quotaLimit} AI credits (resets ${formatResetCycleText(proPkg.resetCycle, t)})`)
                : t('Chưa có hạn mức', 'Quota unavailable'),
              proPkg ? t(`Sinh tối đa ${proPkg.batchConcurrency} batch đồng thời`, `Max ${proPkg.batchConcurrency} concurrent batches`) : t('Chưa có dữ liệu', 'Data unavailable'),
              t('Toàn quyền truy cập JaCoCo Coverage Refinement', 'Full access to JaCoCo Coverage Refinement'),
              t('Tạo test không giới hạn theo module', 'Unlimited generation by module'),
            ],
      isCurrent: isCurrentPro,
      isPaused: isProPaused,
      actionLabel: isCurrentPro ? t('Gia hạn thêm gói PRO', 'Renew PRO plan') : t('Nâng cấp PRO ngay', 'Upgrade to PRO'),
    });
  }

  return (
    <div id="panel-subscription" role="tabpanel" aria-labelledby="tab-subscription" className="space-y-8 animate-fade-in">
      {Boolean(cancelError) && (
        <p role="alert" className="rounded-base border border-border-danger-subtle bg-danger-soft p-3 text-sm text-fg-danger-strong">
          {t('Không thể hủy gói: ', 'Could not cancel plan: ')}
          {getErrorMessage(cancelError)}
        </p>
      )}
      {cancelSuccess && (
        <p role="status" className="rounded-base border border-border-success-subtle bg-success-soft p-3 text-sm text-fg-success-strong">
          {t('Đã hủy gói. Tài khoản đã chuyển về Free.', 'Plan canceled. Your account is now on Free.')}
        </p>
      )}

      <QuotaUsageCard tier={tier} quota={quota} t={t} />

      <div>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-heading font-display">
            {t('Các gói dịch vụ GreyTest', 'GreyTest Subscription Plans')}
          </h2>
          <p className="mt-0.5 text-xs text-body-subtle">
            {t(
              'Lựa chọn gói phù hợp với quy mô kiểm thử và dự án của bạn. Hỗ trợ thanh toán nhanh qua VNPay.',
              'Choose a plan that fits your testing scale and project needs. Quick payment via VNPay.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {packageCards.map((pkgConfig) => (
            <TierPackageCard
              key={pkgConfig.tier}
              config={pkgConfig}
              onSelectTier={onOpenUpgradeModal}
              onDowngradeToFree={onOpenCancelDialog}
              t={t}
            />
          ))}
        </div>
      </div>

      <PaymentHistory
        userId={userId}
        canCancel={isPro || isPlus}
        isCancelling={isCancelling}
        onCancelSubscription={onOpenCancelDialog}
      />
    </div>
  );
}

/**
 * Trang Cài đặt Hệ thống & Gói dịch vụ (SettingsPage).
 * Phân chia theo 3 tab chuyên biệt:
 * 1. Cài đặt chung: Giao diện (Sáng/Tối), Ngôn ngữ (VI/EN), Hỗ trợ & Pháp lý.
 * 2. Gói dịch vụ & Hóa đơn: Hạn mức AI, Bảng giá các gói (Free, PLUS, PRO), Lịch sử thanh toán & Hủy gói.
 * 3. Phản hồi & Báo lỗi: Gửi phản hồi / báo cáo sự cố cho admin và theo dõi tiến độ.
 */
export function SettingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const currentTab: SettingsTab =
    tabParam === 'subscription' || tabParam === 'feedback' ? tabParam : 'general';

  const { data: user } = useCurrentUser();
  const { data: quota } = useUserQuota();
  const { t } = useLanguage();

  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [modalTier, setModalTier] = useState<'PLUS' | 'PRO'>('PRO');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const cancelPlan = useCancelSubscription();

  const { data: publicPackages } = useQuery<PublicTierPackage[]>({
    queryKey: ['public-tier-packages'],
    queryFn: fetchPublicTierPackages,
    staleTime: 10_000,
  });

  const tier = user?.tier ?? quota?.tier ?? 'FREE';

  const openUpgradeModal = (targetTier: 'PLUS' | 'PRO') => {
    // Chặn mở modal nâng cấp trong lúc yêu cầu hủy gói đang xử lý để tránh xung đột trạng thái gói
    if (cancelPlan.isPending) return;
    setModalTier(targetTier);
    setUpgradeModalOpen(true);
  };

  const openCancelDialog = () => {
    if (typeof cancelPlan.reset === 'function') {
      cancelPlan.reset();
    }
    setCancelDialogOpen(true);
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof SettingsIcon }[] = [
    { id: 'general', label: t('Cài đặt chung', 'General'), icon: SettingsIcon },
    { id: 'subscription', label: t('Gói dịch vụ & Hóa đơn', 'Subscription & Invoices'), icon: CreditCard },
    { id: 'feedback', label: t('Phản hồi & Báo lỗi', 'Feedback & Support'), icon: MessageSquare },
  ];

  return (
    <AppShell maxWidth="wide">
      <div className="space-y-6">
        {/* Header điều hướng */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <IconButton
              icon={ArrowLeft}
              label={t('Quay lại danh sách dự án', 'Back to projects')}
              title={t('Quay lại danh sách dự án', 'Back to projects')}
              onClick={() => navigate('/projects')}
            />
            <div>
              <h1 className="font-display text-xl font-semibold text-heading sm:text-2xl md:text-[28px]">
                {t('Cài đặt & Gói dịch vụ', 'Settings & Subscriptions')}
              </h1>
              <p className="text-xs text-body-subtle">
                {t(
                  'Quản lý giao diện, ngôn ngữ hiển thị, gói dịch vụ AI và gửi phản hồi cho ban quản trị.',
                  'Manage display preferences, language, AI subscriptions, and send feedback to admins.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <Link
              to="/profile"
              className="btn btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              <User size={13} />
              {t('Hồ sơ cá nhân', 'User Profile')}
            </Link>
          </div>
        </div>

        {/* Thanh chuyển đổi Tab: dùng pt-1 px-1 để viền gạch chân khớp sát border-b mà không cắt focus outline */}
        <div
          role="tablist"
          aria-label={t('Các mục cài đặt', 'Settings sections')}
          className="no-scrollbar flex gap-3 overflow-x-auto border-b border-border-default px-1 pt-1 sm:gap-6"
        >
          {tabs.map((tabItem) => {
            const Icon = tabItem.icon;
            const isSelected = currentTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                role="tab"
                id={`tab-${tabItem.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tabItem.id}`}
                data-testid={`tab-${tabItem.id}`}
                onClick={() => setSearchParams({ tab: tabItem.id })}
                className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 pb-3 pt-1 text-xs font-semibold transition-colors sm:text-sm ${
                  isSelected
                    ? 'border-brand text-fg-brand-strong'
                    : 'border-transparent text-body-subtle hover:border-border-default-strong hover:text-heading'
                }`}
              >
                <Icon size={16} />
                <span>{tabItem.label}</span>
              </button>
            );
          })}
        </div>

        {currentTab === 'general' && <GeneralSettingsTab t={t} />}

        {currentTab === 'subscription' && (
          <SubscriptionTab
            userId={user?.id ?? 0}
            tier={tier}
            quota={quota}
            publicPackages={publicPackages}
            cancelError={cancelPlan.isError ? cancelPlan.error : null}
            cancelSuccess={Boolean(cancelPlan.isSuccess)}
            isCancelling={Boolean(cancelPlan.isPending)}
            onOpenUpgradeModal={openUpgradeModal}
            onOpenCancelDialog={openCancelDialog}
            t={t}
          />
        )}

        {currentTab === 'feedback' && (
          <div id="panel-feedback" role="tabpanel" aria-labelledby="tab-feedback" className="animate-fade-in">
            <UserFeedbackSection />
          </div>
        )}
      </div>

      {upgradeModalOpen && (
        <UpgradeToProModal
          open={upgradeModalOpen}
          defaultTier={modalTier}
          currentTier={tier}
          onClose={() => setUpgradeModalOpen(false)}
        />
      )}

      <ConfirmDialog
        open={cancelDialogOpen}
        title={t('Xác nhận hủy gói dịch vụ?', 'Confirm subscription cancellation?')}
        description={t(
          'Khi hủy, tài khoản sẽ được chuyển về gói FREE ngay lập tức với hạn mức của gói FREE. Bạn có chắc chắn muốn tiếp tục?',
          'Upon cancellation, your account will immediately revert to the FREE tier with the FREE plan quota. Are you sure you want to proceed?'
        )}
        confirmLabel={cancelPlan.isPending ? t('Đang hủy...', 'Cancelling...') : t('Xác nhận hủy', 'Confirm Cancel')}
        cancelLabel={t('Giữ lại gói', 'Keep Plan')}
        variant="danger"
        pending={Boolean(cancelPlan.isPending)}
        onConfirm={() => {
          cancelPlan.mutate(undefined, {
            onSettled: () => setCancelDialogOpen(false),
          });
        }}
        onCancel={() => setCancelDialogOpen(false)}
      />
    </AppShell>
  );
}

export default SettingsPage;
