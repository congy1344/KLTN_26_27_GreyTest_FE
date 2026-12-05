import { ArrowLeft, Compass, FolderKanban, HelpCircle, Home, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicPageLayout } from '../components/PublicPageLayout';
import { Tag } from '../components/Tag';
import { useLanguage } from '../i18n/language';

/** Trang báo lỗi 404 khi đường dẫn không khớp route nào trong hệ thống. */
export function NotFoundPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isAuthenticated =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('greytest.token'));

  return (
    <PublicPageLayout maxWidth="narrow">
      <div className="w-full rounded-base border border-border-default bg-neutral-primary-soft p-6 sm:p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-base border border-border-brand-subtle bg-brand-softer text-fg-brand-strong">
          <Compass size={24} aria-hidden="true" />
        </div>

        <Tag className="font-mono">HTTP 404</Tag>

        <h1 className="mt-3 text-xl sm:text-2xl font-bold text-heading font-display">
          {t('Không tìm thấy trang', 'Page Not Found')}
        </h1>

        <p className="mt-2 text-sm text-body-subtle leading-relaxed">
          {t(
            'Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi. Vui lòng kiểm tra lại URL hoặc quay về trang chính.',
            'The page you are looking for does not exist or may have moved. Please check the URL or return to the main page.'
          )}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link to={isAuthenticated ? '/projects' : '/'} className="btn btn-brand px-4 py-2 text-xs font-semibold flex items-center gap-1.5">
            {isAuthenticated ? <FolderKanban size={14} /> : <Home size={14} />}
            <span>{isAuthenticated ? t('Về trang dự án', 'Back to Projects') : t('Về trang chủ', 'Back to Home')}</span>
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-secondary px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            <span>{t('Quay lại', 'Go Back')}</span>
          </button>

          <Link to="/help" className="btn btn-ghost px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5">
            <HelpCircle size={14} />
            <span>{t('Trợ giúp', 'Help')}</span>
          </Link>
        </div>
      </div>
    </PublicPageLayout>
  );
}

/** Trang báo lỗi 403 khi tài khoản hiện tại không đủ quyền (ví dụ USER truy cập khu vực ADMIN). */
export function ForbiddenPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isAuthenticated =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('greytest.token'));

  return (
    <PublicPageLayout maxWidth="narrow">
      <div className="w-full rounded-base border border-border-danger-subtle bg-neutral-primary-soft p-6 sm:p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-base border border-border-danger-subtle bg-danger-soft text-fg-danger-strong">
          <ShieldAlert size={24} aria-hidden="true" />
        </div>

        <Tag variant="status" tone="danger" icon={ShieldAlert} className="font-mono">HTTP 403</Tag>

        <h1 className="mt-3 text-xl sm:text-2xl font-bold text-heading font-display">
          {t('Không có quyền truy cập', 'Access Forbidden')}
        </h1>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link to={isAuthenticated ? '/projects' : '/'} className="btn btn-brand px-4 py-2 text-xs font-semibold flex items-center gap-1.5">
            {isAuthenticated ? <FolderKanban size={14} /> : <Home size={14} />}
            <span>{isAuthenticated ? t('Về trang dự án', 'Back to Projects') : t('Về trang chủ', 'Back to Home')}</span>
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-secondary px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            <span>{t('Quay lại', 'Go Back')}</span>
          </button>
        </div>
      </div>
    </PublicPageLayout>
  );
}
