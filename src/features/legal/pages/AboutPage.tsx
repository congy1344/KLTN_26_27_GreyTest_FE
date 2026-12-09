import {
  CheckCircle2,
  Code2,
  Cpu,
  GitBranch,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../../../shared/components/PublicPageLayout';
import { Tag } from '../../../shared/components/Tag';
import { useLanguage } from '../../../shared/i18n/language';

/**
 * Trang giới thiệu tổng quan về hệ thống GreyTest, triết lý kiểm thử Grey-box,
 * kiến trúc kỹ thuật cốt lõi và thông tin nhóm sinh viên thực hiện.
 */
export function AboutPage() {
  const { t } = useLanguage();
  const isAuthenticated =
    typeof window !== 'undefined' && Boolean(localStorage.getItem('greytest.token'));

  const approaches = [
    {
      name: 'Black-box',
      badge: t('Chỉ nhìn yêu cầu', 'Requirement-only'),
      description: t(
        'Hiểu hành vi mong đợi từ mô tả nghiệp vụ nhưng không thấy các nhánh if, switch hoặc vòng lặp bên trong source code, nên dễ bỏ sót các nhánh xử lý rẽ nhánh.',
        'Knows expected behaviour from specifications, but cannot see internal if, switch, or loop branches in source code, often missing edge execution paths.'
      ),
      highlighted: false,
    },
    {
      name: 'White-box',
      badge: t('Chỉ nhìn mã nguồn', 'Code-only'),
      description: t(
        'Đọc trực tiếp mã nguồn để phủ nhánh nhanh, nhưng dễ lấy chính code hiện tại làm đáp án — nếu code triển khai sai nghiệp vụ, test sinh ra cũng sai theo.',
        'Reads source directly for branch coverage, yet treats current code as the oracle—so buggy implementations get tests that reinforce the bug.'
      ),
      highlighted: false,
    },
    {
      name: 'Grey-box (GreyTest)',
      badge: t('AST + Business Rule duyệt bởi bạn', 'AST + Human-approved Rules'),
      description: t(
        'Kết hợp phân tích tĩnh AST để tìm đủ các nhánh cần kiểm tra trong Spring Boot Service, đồng thời lấy kỳ vọng đúng từ Business Rules do bạn rà soát và phê duyệt.',
        'Combines static AST analysis to cover every branch in Spring Boot Services while grounding expected results in Business Rules reviewed and approved by you.'
      ),
      highlighted: true,
    },
  ];

  const capabilities = [
    {
      icon: Code2,
      title: t('Phân tích tĩnh JavaParser (JAVA_21)', 'Static Analysis with JavaParser (JAVA_21)'),
      description: t(
        'Quét dự án Java 8–21 (đơn hoặc đa module) với 6 bộ trích xuất cốt lõi: class, method, annotation chọn lọc, REST endpoint và quan hệ Controller → Service → Repository, kết hợp đọc Existing Test Context và AST diff khi cập nhật source.',
        'Scans single or multi-module Java 8–21 projects using 6 core extractors (classes, methods, relevant annotations, REST endpoints, Controller–Service–Repository links), Existing Test Context, and incremental AST diff.'
      ),
    },
    {
      icon: Sparkles,
      title: t('Human-in-the-Loop ở từng bước', 'Step-by-step Human-in-the-Loop'),
      description: t(
        'AI không tự ý chốt nghiệp vụ. Bạn kiểm duyệt Business Rules, Test Plan 4 nhóm tình huống và Test Case chuẩn 8 trường trước khi chuyển tiếp sang sinh mã kiểm thử.',
        'AI never silently overrides business intent. You inspect and approve Business Rules, 4-category Test Plans, and 8-field Test Cases before advancing.'
      ),
    },
    {
      icon: Play,
      title: t('Docker Sandbox & JaCoCo Refinement', 'Docker Sandbox & JaCoCo Refinement'),
      description: t(
        'Biên dịch và chạy Unit Test JUnit 5 + Mockito thực tế trong hộp cát cô lập; tự sửa lỗi biên dịch nhưng giữ nguyên lỗi assertion để phát hiện sai lệch nghiệp vụ thật, kèm vòng lặp JaCoCo Refinement phủ nhánh còn sót.',
        'Compiles and runs JUnit 5 + Mockito tests in an isolated sandbox; repairs compilation errors automatically while preserving assertion failures to surface real bugs, plus JaCoCo Refinement for uncovered branches.'
      ),
    },
    {
      icon: GitBranch,
      title: t('Truy vết hai chiều & Xuất báo cáo', 'Bidirectional Traceability & Exports'),
      description: t(
        'Liên kết xuyên suốt từ Business Rule → Test Plan → Test Case → Unit Test, hỗ trợ tải trọn bộ mã nguồn test (.zip) và xuất báo cáo Markdown / JSON phục vụ nghiệm thu.',
        'Links every artifact across Business Rule → Test Plan → Test Case → Unit Test, exporting runnable Unit Test bundles (.zip) and Markdown / JSON summary reports.'
      ),
    },
  ];

  return (
    <PublicPageLayout>
      <div className="space-y-8">
        <section className="rounded-base border border-border-default bg-neutral-primary-soft p-6 sm:p-8 shadow-sm">
          <Tag className="inline-flex items-center gap-1.5">
            <Layers size={12} aria-hidden="true" />
            <span>{t('Về GreyTest', 'About GreyTest')}</span>
          </Tag>

          <h1 className="mt-3 max-w-4xl text-2xl sm:text-3xl font-bold text-heading font-display">
            {t(
              'AI QA Agent theo hướng Grey-box cho dự án Java Spring Boot',
              'Grey-box AI QA Agent for Java Spring Boot projects'
            )}
          </h1>

          <p className="mt-3 max-w-3xl text-sm sm:text-base text-body-subtle leading-relaxed">
            {t(
              'GreyTest giúp đội ngũ kỹ sư phần mềm rút ngắn thời gian thiết kế Test Plan, Test Case và viết Unit Test JUnit 5 + Mockito, đồng thời giữ quyền kiểm soát kỳ vọng nghiệp vụ trong tay con người.',
              'GreyTest helps software engineers cut manual effort in Test Plan design, Test Case authoring, and JUnit 5 + Mockito Unit Testing while keeping business expectations under human control.'
            )}
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-xs">
            <Link to="/help" className="btn btn-brand px-4 py-2 font-semibold">
              {t('Xem hướng dẫn 7 bước', 'View 7-step guide')}
            </Link>
            <Link
              to={isAuthenticated ? '/projects' : '/register'}
              className="btn btn-secondary px-4 py-2 font-semibold"
            >
              {isAuthenticated ? t('Mở dự án của tôi', 'Open my projects') : t('Bắt đầu miễn phí', 'Start for free')}
            </Link>
          </div>
        </section>

        <section aria-labelledby="about-comparison-title" className="space-y-4">
          <div>
            <h2 id="about-comparison-title" className="text-xl font-bold text-heading font-display">
              {t('Vì sao chọn hướng tiếp cận Grey-box?', 'Why choose a Grey-box approach?')}
            </h2>
            <p className="mt-1 text-sm text-body-subtle">
              {t(
                'So sánh nhanh giữa ba hướng tiếp cận sinh kiểm thử tự động phổ biến.',
                'A quick comparison across three common automated test generation approaches.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {approaches.map((item) => (
              <div
                key={item.name}
                className={`rounded-base border p-5 shadow-xs ${
                  item.highlighted
                    ? 'border-border-brand-subtle bg-brand-softer/40 ring-1 ring-border-brand-subtle/60'
                    : 'border-border-default bg-neutral-primary-soft'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-heading">{item.name}</h3>
                  <span
                    className={`rounded-control px-2.5 py-0.5 text-xs font-semibold ${
                      item.highlighted
                        ? 'bg-brand-softer text-fg-brand-strong'
                        : 'bg-neutral-secondary-medium text-body-subtle'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-body">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="about-architecture-title" className="space-y-4">
          <div>
            <h2 id="about-architecture-title" className="text-xl font-bold text-heading font-display">
              {t('Năng lực kỹ thuật cốt lõi', 'Core technical capabilities')}
            </h2>
            <p className="mt-1 text-sm text-body-subtle">
              {t(
                'Tập trung chuyên sâu cho hệ sinh thái Spring Boot 3, Java 8–21, Maven và Gradle.',
                'Purpose-built for Spring Boot 3, Java 8–21, Maven, and Gradle ecosystems.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-base border border-border-default bg-neutral-primary-soft p-5 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-default bg-brand-softer text-fg-brand-strong">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-semibold text-heading">{cap.title}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-body">{cap.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-base border border-border-default bg-neutral-primary-soft p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-fg-brand-strong">
                <GraduationCap size={16} aria-hidden="true" />
                <span>{t('Bối cảnh học thuật & Nhóm thực hiện', 'Academic Context & Team')}</span>
              </div>
              <h2 className="text-xl font-bold text-heading font-display">
                {t('Đồ án tốt nghiệp ngành Kỹ thuật phần mềm', 'Software Engineering Graduation Project')}
              </h2>
              <p className="text-sm leading-relaxed text-body">
                {t(
                  'GreyTest được nghiên cứu và phát triển tại Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP. Hồ Chí Minh (IUH) với mục tiêu kết hợp Static Analysis, Large Language Models và cơ chế Human-in-the-Loop vào quy trình đảm bảo chất lượng phần mềm.',
                  'GreyTest was researched and built at the Faculty of Information Technology, Industrial University of Ho Chi Minh City (IUH), bringing Static Analysis, LLMs, and Human-in-the-Loop governance into practical software QA.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-base border border-border-default-subtle bg-neutral-secondary-soft p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-fg-brand-strong">
                  <Users size={14} aria-hidden="true" />
                  <span>{t('Thành viên 1', 'Author 1')}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-heading">{t('Huỳnh Công Ý', 'Huynh Cong Y')}</p>
                <p className="mt-0.5 text-xs text-body-subtle">{t('Kỹ thuật phần mềm · IUH', 'Software Engineering · IUH')}</p>
              </div>
              <div className="rounded-base border border-border-default-subtle bg-neutral-secondary-soft p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-fg-brand-strong">
                  <Cpu size={14} aria-hidden="true" />
                  <span>{t('Thành viên 2', 'Author 2')}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-heading">{t('Nguyễn Văn Khải Tiến', 'Nguyen Van Khai Tien')}</p>
                <p className="mt-0.5 text-xs text-body-subtle">{t('Kỹ thuật phần mềm · IUH', 'Software Engineering · IUH')}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border-default-subtle pt-5 text-xs">
            <Link to="/security" className="btn btn-secondary px-4 py-2 font-semibold inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>{t('Xem An toàn & Sandbox', 'View Security & Sandbox')}</span>
            </Link>
            <Link to="/contact" className="btn btn-secondary px-4 py-2 font-semibold">
              {t('Liên hệ & Hỗ trợ', 'Contact & Support')}
            </Link>
            <Link to="/terms" className="btn btn-ghost px-4 py-2 font-semibold">
              {t('Điều khoản sử dụng', 'Terms of Use')}
            </Link>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
