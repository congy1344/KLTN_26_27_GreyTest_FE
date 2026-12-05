import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../../../shared/components/PublicPageLayout';
import { Tag } from '../../../shared/components/Tag';
import { useLanguage } from '../../../shared/i18n/language';

export interface LegalHighlight {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface LegalSectionPoint {
  label: string;
  detail: string;
}

export interface LegalSection {
  id: string;
  icon: LucideIcon;
  shortLabel: string;
  title: string;
  summary: string;
  points: LegalSectionPoint[];
}

export interface LegalRelatedLink {
  to: string;
  label: string;
  primary?: boolean;
}

interface LegalDocumentLayoutProps {
  badgeIcon: LucideIcon;
  badgeLabel: string;
  title: string;
  subtitle?: string;
  heroActions?: LegalRelatedLink[];
  highlights: LegalHighlight[];
  sections: LegalSection[];
  relatedLinks: LegalRelatedLink[];
}

/**
 * Khung trình bày tài liệu pháp lý / bảo mật / hướng dẫn thân thiện với người dùng:
 * gồm phần tóm tắt nhanh, mục lục tự động đồng bộ theo vị trí cuộn trang và nội dung phân tầng (tóm tắt + gạch đầu dòng).
 */
export function LegalDocumentLayout({
  badgeIcon: BadgeIcon,
  badgeLabel,
  title,
  subtitle,
  heroActions,
  highlights,
  sections,
  relatedLinks,
}: LegalDocumentLayoutProps) {
  const { t } = useLanguage();
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? '');
  const lockUntilRef = useRef(0);
  const sectionIdsKey = sections.map((section) => section.id).join('|');

  useEffect(() => {
    const sectionIds = sectionIdsKey ? sectionIdsKey.split('|') : [];
    if (typeof window === 'undefined' || sectionIds.length === 0) {
      setActiveId('');
      return;
    }

    const firstId = sectionIds[0] ?? '';

    const resolveActiveId = () => {
      if (
        document.documentElement.scrollHeight > window.innerHeight &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24
      ) {
        return sectionIds[sectionIds.length - 1];
      }

      // Tính mốc kích hoạt phía dưới thanh header cố định (64px) và khoảng đệm cuộn
      const offset = 140;
      let current = firstId;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.height > 0 && rect.top <= offset) {
          current = id;
        }
      }
      return current;
    };

    const hashId = window.location.hash.replace(/^#/, '');
    if (hashId && sectionIds.includes(hashId)) {
      setActiveId(hashId);
    } else {
      setActiveId(resolveActiveId());
    }

    let rafId: number | null = null;
    const syncOnScroll = () => {
      if (Date.now() < lockUntilRef.current) return;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setActiveId(resolveActiveId());
      });
    };

    window.addEventListener('scroll', syncOnScroll, { passive: true });
    window.addEventListener('resize', syncOnScroll, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', syncOnScroll);
      window.removeEventListener('resize', syncOnScroll);
    };
  }, [sectionIdsKey]);

  const handleTocClick = (event: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    event.preventDefault();
    lockUntilRef.current = Date.now() + 500;
    setActiveId(sectionId);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${sectionId}`);
      const target = document.getElementById(sectionId);
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <PublicPageLayout>
      <div className="space-y-6">
        <section className="rounded-base border border-border-default bg-neutral-primary-soft p-6 sm:p-8 shadow-sm">
          <Tag className="inline-flex items-center gap-1.5">
            <BadgeIcon size={12} aria-hidden="true" />
            <span>{badgeLabel}</span>
          </Tag>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-heading font-display">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 max-w-4xl text-sm text-body-subtle leading-relaxed">
              {subtitle}
            </p>
          )}

          {heroActions && heroActions.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2.5 text-xs">
              {heroActions.map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className={`btn px-4 py-2 font-semibold ${
                    action.primary ? 'btn-brand' : 'btn-secondary'
                  }`}
                >
                  {action.label}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-base border border-border-default-subtle bg-neutral-secondary-soft p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-softer text-fg-brand-strong">
                      <Icon size={14} aria-hidden="true" />
                    </span>
                    <h2 className="text-sm font-semibold text-heading">{item.title}</h2>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-body-subtle leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <aside className="lg:sticky lg:top-24">
            <nav
              aria-label={t('Mục lục trang', 'Page contents')}
              className="rounded-base border border-border-default bg-neutral-primary-soft p-4 sm:p-5 shadow-2xs"
            >
              <p className="hidden lg:block px-3.5 pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-heading">
                {t('Mục lục', 'Contents')}
              </p>
              <ol className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
                {sections.map((section, idx) => {
                  const isActive = activeId === section.id;
                  return (
                    <li key={section.id} className="shrink-0 lg:shrink">
                      <a
                        href={`#${section.id}`}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={(event) => handleTocClick(event, section.id)}
                        className={`flex items-center gap-2.5 rounded-control lg:rounded-default px-3.5 py-2.5 text-sm transition-colors ${
                          isActive
                            ? 'bg-brand-softer text-fg-brand-strong font-semibold'
                            : 'text-body-subtle hover:bg-neutral-secondary-soft hover:text-heading'
                        }`}
                      >
                        <span className="text-sm font-mono opacity-75">{idx + 1}.</span>
                        <span className="whitespace-nowrap lg:whitespace-normal">
                          {section.shortLabel}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </aside>

          <div className="space-y-5 min-w-0">
            <div className="rounded-base border border-border-default bg-neutral-primary-soft shadow-sm divide-y divide-border-default-subtle">
              {sections.map((section) => {
                const SectionIcon = section.icon;
                return (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-24 p-5 sm:p-7"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-default border border-border-brand-subtle bg-brand-softer text-fg-brand-strong">
                        <SectionIcon size={18} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg sm:text-xl font-semibold text-heading">
                          {section.title}
                        </h2>
                        <p className="mt-1 text-sm text-body-subtle leading-relaxed">
                          {section.summary}
                        </p>
                      </div>
                    </div>

                    <ul className="mt-4 space-y-2.5 pl-0 sm:pl-[54px]">
                      {section.points.map((point) => (
                        <li
                          key={point.label}
                          className="flex items-start gap-2.5 text-sm sm:text-[15px] text-body leading-relaxed"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-fg-brand-strong"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-semibold text-heading">{point.label}: </span>
                            {point.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {relatedLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="btn btn-secondary px-4 py-2 font-semibold"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PublicPageLayout>
  );
}
