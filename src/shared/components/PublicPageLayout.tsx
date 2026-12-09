import type { ReactNode } from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { LanguageToggle } from './LanguageToggle';
import { PublicFooter } from './PublicFooter';
import { ThemeToggle } from './ThemeToggle';
import { useLanguage } from '../i18n/language';

interface PublicPageLayoutProps {
  children: ReactNode;
  maxWidth?: 'narrow' | 'default';
  showBackBar?: boolean;
}

/**
 * Khung giao diện dùng chung cho các trang công khai và trang thông báo lỗi (Trợ giúp, Điều khoản, Bảo mật, 403/404).
 */
export function PublicPageLayout({ children, maxWidth = 'default', showBackBar }: PublicPageLayoutProps) {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAuthenticated =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('greytest.token'));
  const homeTo = isAuthenticated ? '/projects' : '/';
  const shouldShowBackBar = showBackBar ?? maxWidth !== 'narrow';
  const showFullChrome = maxWidth !== 'narrow';

  const navItems = [
    { to: '/about', label: t('Về GreyTest', 'About') },
    { to: '/help', label: t('Hướng dẫn', 'Guide') },
    { to: '/security', label: t('An toàn', 'Security') },
    { to: '/contact', label: t('Liên hệ', 'Contact') },
  ];

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(homeTo);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-neutral-primary text-body">
      <header className="sticky top-0 z-40 border-b border-border-default-subtle bg-neutral-primary-soft/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to={homeTo} aria-label="GreyTest" className="rounded-control">
            <BrandMark size={26} withWordmark />
          </Link>

          {showFullChrome && (
            <nav aria-label={t('Điều hướng công khai', 'Public navigation')} className="hidden items-center gap-1 text-sm md:flex">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={pathname === item.to ? 'page' : undefined}
                  className="landing-link"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle />
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to="/projects" className="btn btn-brand px-3 py-1.5 text-xs font-semibold">
                {t('Dự án của tôi', 'My Projects')}
              </Link>
            ) : (
              <Link to="/login" className="btn btn-brand px-3 py-1.5 text-xs font-semibold">
                {t('Đăng nhập', 'Sign in')}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main
        className={`flex-1 w-full mx-auto px-4 py-8 sm:px-6 sm:py-10 ${
          maxWidth === 'narrow' ? 'max-w-xl flex items-center justify-center' : 'max-w-7xl'
        }`}
      >
        {shouldShowBackBar && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="btn btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{t('Quay lại', 'Back')}</span>
            </button>

            {isAuthenticated && (
              <Link
                to="/settings"
                className="btn btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Settings size={14} aria-hidden="true" />
                <span>{t('Cài đặt chung', 'General Settings')}</span>
              </Link>
            )}
          </div>
        )}
        {children}
      </main>

      {showFullChrome && <PublicFooter maxWidth="7xl" />}
    </div>
  );
}
