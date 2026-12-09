import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LifeBuoy,
  MessageSquareText,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../../../shared/components/PublicPageLayout';
import { Tag } from '../../../shared/components/Tag';
import { useLanguage } from '../../../shared/i18n/language';

/**
 * Trang Liên hệ & Hỗ trợ kỹ thuật GreyTest — dẫn hướng tới kênh phản hồi chính thức
 * trong ứng dụng, tài liệu hướng dẫn và thông tin nhóm phát triển.
 */
export function ContactPage() {
  const { t } = useLanguage();
  const isAuthenticated =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('greytest.token'));

  const channels = [
    {
      icon: MessageSquareText,
      title: t('Phản hồi & Báo lỗi trong ứng dụng', 'In-app Feedback & Bug Reports'),
      description: t(
        'Kênh tiếp nhận chính thức cho lỗi phân tích AST, sự cố giao dịch VNPay hoặc góp ý cải tiến tính năng kèm theo dõi trạng thái xử lý.',
        'Primary channel for AST analysis issues, VNPay billing questions, or feature suggestions with tracked status updates.'
      ),
      actionTo: isAuthenticated ? '/settings?tab=feedback' : '/login',
      actionLabel: isAuthenticated
        ? t('Mở mục Phản hồi', 'Open Feedback')
        : t('Đăng nhập để gửi phản hồi', 'Sign in to submit feedback'),
      primary: true,
    },
    {
      icon: BookOpen,
      title: t('Tài liệu & Hướng dẫn nhanh', 'Guides & Documentation'),
      description: t(
        'Tra cứu quy trình 7 bước Grey-box, cách xử lý khi test sai assertion trong Sandbox và câu hỏi thường gặp trước khi gửi yêu cầu.',
        'Check the 7-step Grey-box workflow, Sandbox assertion troubleshooting, and frequently asked questions before filing a request.'
      ),
      actionTo: '/help',
      actionLabel: t('Xem Hướng dẫn sử dụng', 'View User Guide'),
      primary: false,
    },
    {
      icon: GraduationCap,
      title: t('Thông tin nhóm phát triển', 'Development Team'),
      description: t(
        'Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP. Hồ Chí Minh (IUH). Thực hiện bởi Huỳnh Công Ý và Nguyễn Văn Khải Tiến.',
        'Faculty of Information Technology, Industrial University of Ho Chi Minh City (IUH). Built by Huynh Cong Y and Nguyen Van Khai Tien.'
      ),
      actionTo: '/about',
      actionLabel: t('Tìm hiểu về GreyTest', 'About GreyTest'),
      primary: false,
    },
  ];

  const checklist = [
    {
      title: t('Phiên bản Java & Build tool', 'Java version & Build tool'),
      detail: t(
        'Ghi rõ dự án dùng Maven hay Gradle và phiên bản Java (hỗ trợ Java 8–21 trên Spring Boot).',
        'Mention whether your project uses Maven or Gradle and your Java version (Java 8–21 on Spring Boot).'
      ),
    },
    {
      title: t('Bước đang thực hiện', 'Workflow step'),
      detail: t(
        'Cho biết sự cố xảy ra ở bước Import, AST, Business Rules, Test Plan, Test Case hay Docker Sandbox.',
        'Specify if the issue occurred during Import, AST, Business Rules, Test Plan, Test Case, or Docker Sandbox.'
      ),
    },
    {
      title: t('Thông báo lỗi cụ thể', 'Exact error details'),
      detail: t(
        'Đính kèm thông báo lỗi trên giao diện hoặc mô tả thao tác dẫn tới sự cố để rút ngắn thời gian kiểm tra.',
        'Include the UI error message or reproduction steps so we can diagnose the issue faster.'
      ),
    },
    {
      title: t('Không chia sẻ thông tin nhạy cảm', 'Keep credentials private'),
      detail: t(
        'Tuyệt đối không gửi mật khẩu, mã OTP hoặc token truy cập cá nhân vào nội dung báo lỗi.',
        'Never paste passwords, OTP codes, or personal access tokens into support messages.'
      ),
    },
  ];

  return (
    <PublicPageLayout>
      <div className="space-y-8">
        <section className="rounded-base border border-border-default bg-neutral-primary-soft p-6 sm:p-8 shadow-sm">
          <Tag className="inline-flex items-center gap-1.5">
            <LifeBuoy size={12} aria-hidden="true" />
            <span>{t('Liên hệ & Hỗ trợ', 'Contact & Support')}</span>
          </Tag>

          <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-heading font-display">
            {t('Liên hệ & Hỗ trợ kỹ thuật GreyTest', 'GreyTest Contact & Technical Support')}
          </h1>

          <p className="mt-3 max-w-3xl text-sm sm:text-base text-body-subtle leading-relaxed">
            {t(
              'Chọn kênh phù hợp bên dưới để báo lỗi kỹ thuật, tra cứu tài liệu sử dụng hoặc kết nối với nhóm phát triển đồ án GreyTest.',
              'Choose the right channel below to report a technical issue, browse documentation, or learn more about the GreyTest project team.'
            )}
          </p>
        </section>

        <section aria-label={t('Kênh hỗ trợ', 'Support channels')} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {channels.map((channel) => {
            const Icon = channel.icon;
            return (
              <div
                key={channel.title}
                className="flex flex-col justify-between rounded-base border border-border-default bg-neutral-primary-soft p-5 shadow-xs"
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-default bg-brand-softer text-fg-brand-strong">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-base font-semibold text-heading">{channel.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-body">{channel.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-border-default-subtle">
                  <Link
                    to={channel.actionTo}
                    className={`btn w-full justify-center text-xs font-semibold ${
                      channel.primary ? 'btn-brand' : 'btn-secondary'
                    }`}
                  >
                    {channel.actionLabel}
                  </Link>
                </div>
              </div>
            );
          })}
        </section>

        <section className="rounded-base border border-border-default bg-neutral-primary-soft p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-fg-brand-strong shrink-0" aria-hidden="true" />
            <h2 className="text-lg sm:text-xl font-bold text-heading font-display">
              {t('Thông tin nên chuẩn bị khi gửi báo lỗi', 'Helpful details to include when reporting an issue')}
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {checklist.map((item) => (
              <div
                key={item.title}
                className="rounded-base border border-border-default-subtle bg-neutral-secondary-soft p-4"
              >
                <h3 className="text-sm font-semibold text-heading">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-body-subtle">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border-default-subtle pt-5 text-xs">
            <Link to="/security" className="btn btn-secondary px-4 py-2 font-semibold inline-flex items-center gap-1.5">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{t('An toàn & Sandbox', 'Security & Sandbox')}</span>
            </Link>
            <Link to="/terms" className="btn btn-secondary px-4 py-2 font-semibold">
              {t('Điều khoản sử dụng', 'Terms of Use')}
            </Link>
            <Link to="/privacy" className="btn btn-secondary px-4 py-2 font-semibold">
              {t('Chính sách bảo mật', 'Privacy Policy')}
            </Link>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
