import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { useLanguage } from '../i18n/language';

interface PublicFooterProps {
  maxWidth?: '6xl' | '7xl' | 'wide';
}

interface FooterLinkItem {
  to: string;
  label: string;
}

/**
 * Chân trang dùng chung cho LandingPage và các trang thông tin công khai.
 * Tự động điều chỉnh nhóm liên kết Sản phẩm / Tài khoản theo trạng thái đăng nhập.
 */
export function PublicFooter({ maxWidth = '6xl' }: PublicFooterProps) {
  const { t } = useLanguage();
  const isAuthenticated =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('greytest.token'));

  const containerClass =
    maxWidth === 'wide'
      ? 'mx-auto max-w-[1400px] px-4 sm:px-8'
      : maxWidth === '7xl'
        ? 'mx-auto max-w-7xl px-4 sm:px-6'
        : 'mx-auto max-w-6xl px-4 sm:px-8';

  const productLinks: FooterLinkItem[] = isAuthenticated
    ? [
        { to: '/projects', label: t('Quản lý dự án', 'Manage projects') },
        { to: '/projects/new', label: t('Tạo dự án mới', 'Create new project') },
        { to: '/settings', label: t('Gói dịch vụ & Cài đặt', 'Plans & Settings') },
        { to: '/settings?tab=feedback', label: t('Phản hồi & Báo lỗi', 'Feedback & Bug reports') },
      ]
    : [
        { to: '/#how-it-works', label: t('Quy trình hoạt động', 'How GreyTest works') },
        { to: '/#grey-box', label: t('Phương pháp Grey-box', 'Grey-box testing') },
        { to: '/#traceability', label: t('Ma trận truy vết', 'Traceability matrix') },
        { to: '/#pricing', label: t('Gói dịch vụ & Bảng giá', 'Plans & Pricing') },
        { to: '/#faq', label: t('Câu hỏi thường gặp', 'Frequently asked questions') },
      ];

  const resourceLinks: FooterLinkItem[] = [
    { to: '/help', label: t('Hướng dẫn sử dụng', 'User guide') },
    { to: '/security', label: t('An toàn & Sandbox', 'Security & Sandbox') },
    { to: '/about', label: t('Về GreyTest', 'About GreyTest') },
    { to: '/contact', label: t('Liên hệ & Hỗ trợ', 'Contact & Support') },
  ];

  const legalAndAccountLinks: FooterLinkItem[] = [
    { to: '/terms', label: t('Điều khoản sử dụng', 'Terms of Use') },
    { to: '/privacy', label: t('Chính sách bảo mật', 'Privacy Policy') },
    ...(isAuthenticated
      ? []
      : [
          { to: '/login', label: t('Đăng nhập tài khoản', 'Sign in to account') },
          { to: '/register', label: t('Đăng ký miễn phí', 'Create free account') },
        ]),
  ];

  const renderColumn = (heading: string, links: FooterLinkItem[], colSpanClass: string) => (
    <div className={colSpanClass}>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-heading">{heading}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="text-body-subtle transition-colors duration-150 hover:text-heading"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="border-t border-border-default-subtle bg-neutral-primary-soft text-body">
      <div className={containerClass}>
        <div className="grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <Link
              to={isAuthenticated ? '/projects' : '/'}
              aria-label={t('Trang chủ GreyTest', 'GreyTest Home')}
              className="inline-flex rounded-control"
            >
              <BrandMark size={24} withWordmark />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-body-subtle">
              {t(
                'Hệ thống AI QA Agent theo hướng Grey-box hỗ trợ phân tích mã nguồn, sinh Test Plan, Test Case và Unit Test cho dự án Java Spring Boot.',
                'Grey-box AI QA Agent supporting static analysis, Test Plans, Test Cases, and JUnit 5 Unit Tests for Java Spring Boot projects.'
              )}
            </p>
            <p className="font-mono text-xs text-body-subtle">
              Java 8–21 · Spring Boot · JUnit 5 · JaCoCo
            </p>
          </div>

          {renderColumn(
            isAuthenticated ? t('Không gian làm việc', 'Workspace') : t('Sản phẩm', 'Product'),
            productLinks,
            'lg:col-span-3'
          )}
          {renderColumn(t('Tài nguyên', 'Resources'), resourceLinks, 'lg:col-span-3')}
          {renderColumn(
            isAuthenticated ? t('Pháp lý', 'Legal') : t('Pháp lý & Tài khoản', 'Legal & Account'),
            legalAndAccountLinks,
            'lg:col-span-2'
          )}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-border-default-subtle py-6 text-center text-xs text-body-subtle sm:flex-row sm:text-left">
          <p>
            © 2026 GreyTest ·{' '}
            {t(
              'Đồ án tốt nghiệp ngành Kỹ thuật phần mềm · Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP. Hồ Chí Minh',
              'Software Engineering graduation project · Faculty of Information Technology, Industrial University of Ho Chi Minh City'
            )}
          </p>
          <p className="shrink-0">
            <span className="whitespace-nowrap">{t('Huỳnh Công Ý', 'Huynh Cong Y')}</span>
            {' · '}
            <span className="whitespace-nowrap">{t('Nguyễn Văn Khải Tiến', 'Nguyen Van Khai Tien')}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
