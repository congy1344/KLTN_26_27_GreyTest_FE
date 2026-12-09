import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, ChevronDown, FileSearch, GitBranch, ListChecks, PlayCircle, Sparkles, Upload } from 'lucide-react';
import { BrandMark } from '../../../shared/components/BrandMark';
import { CodeBlock } from '../../../shared/components/CodeBlock';
import { LanguageToggle } from '../../../shared/components/LanguageToggle';
import { PublicFooter } from '../../../shared/components/PublicFooter';
import { Tag } from '../../../shared/components/Tag';
import { ThemeToggle } from '../../../shared/components/ThemeToggle';
import { useLanguage } from '../../../shared/i18n/language';
import { fetchPublicTierPackages, type PublicTierPackage } from '../../payment/api/payment-api';
import { TIER_STYLE } from '../../payment/tier-style';
import { LandingSectionNav } from '../components/LandingSectionNav';

// Đoạn mã thật trong dự án mẫu course-registration, dùng để minh hoạ cách GreyTest bám theo từng nhánh.
const SAMPLE_SOURCE = `private void assertNoResourceConflict(ClassSection section) {
    List<ClassSection> others = sectionRepository
        .findBySemesterIdAndStatusNot(semesterId, SectionStatus.CANCELLED);
    for (ClassSection other : others) {
        if (!section.overlapsWith(other)) {
            continue;
        }
        if (section.getRoom().equalsIgnoreCase(other.getRoom())) {
            throw new BusinessException("Phòng " + section.getRoom() + " đã có lớp trong khung giờ này");
        }
        if (section.getLecturer().equalsIgnoreCase(other.getLecturer())) {
            throw new BusinessException("Giảng viên đã có lớp trong khung giờ này");
        }
    }
}`;

const SAMPLE_START = 136;
const SECTION_IDS = ['how-it-works', 'grey-box', 'traceability', 'pricing', 'faq'] as const;
const SCROLL_SPY_OFFSET = 140;

/** Trang giới thiệu trước khi đăng nhập: GreyTest làm gì, theo các bước nào, vì sao gọi là grey-box, bảng giá 3 gói và FAQ. */
export function LandingPage() {
  const { t } = useLanguage();
  const { hash, key: locationKey } = useLocation();
  const isSignedIn = Boolean(localStorage.getItem('greytest.token'));
  const [activeSection, setActiveSection] = useState<string>('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const scrollLockUntilRef = useRef(0);

  // Lấy cấu hình 3 gói công khai (FREE, PLUS, PRO) để hiển thị giá & hạn mức theo thiết lập mới nhất từ Admin.
  const { data: publicPackages } = useQuery<PublicTierPackage[]>({
    queryKey: ['public-tier-packages'],
    queryFn: fetchPublicTierPackages,
    staleTime: 30_000,
    enabled: !isSignedIn,
  });

  // Theo dõi vị trí cuộn để highlight đúng mục đang xem trên thanh điều hướng header.
  useEffect(() => {
    if (isSignedIn) return;

    const updateActiveSection = () => {
      const scrolled = window.scrollY > 12;
      setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));

      // Tạm khóa scroll-spy trong lúc đang cuộn mượt tới mục vừa bấm để pill trượt thẳng, không chớp qua các mục trung gian.
      if (Date.now() < scrollLockUntilRef.current) {
        return;
      }

      const scrollHeight = document.documentElement.scrollHeight;
      const atBottom =
        scrollHeight > window.innerHeight &&
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= scrollHeight - 24;

      if (atBottom) {
        const lastId = SECTION_IDS[SECTION_IDS.length - 1];
        setActiveSection((prev) => (prev === lastId ? prev : lastId));
        return;
      }

      let current = '';
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0 && rect.top === 0) continue;
        if (rect.top <= SCROLL_SPY_OFFSET) {
          current = id;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const releaseScrollLock = () => {
      scrollLockUntilRef.current = 0;
    };

    const handleScrollKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'PageUp' ||
        event.key === 'PageDown' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === ' '
      ) {
        releaseScrollLock();
      }
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection, { passive: true });
    window.addEventListener('wheel', releaseScrollLock, { passive: true });
    window.addEventListener('touchstart', releaseScrollLock, { passive: true });
    window.addEventListener('keydown', handleScrollKeyDown);
    window.addEventListener('scrollend', releaseScrollLock, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
      window.removeEventListener('wheel', releaseScrollLock);
      window.removeEventListener('touchstart', releaseScrollLock);
      window.removeEventListener('keydown', handleScrollKeyDown);
      window.removeEventListener('scrollend', releaseScrollLock);
    };
  }, [isSignedIn]);

  const scrollToSection = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (!target || typeof target.scrollIntoView !== 'function') return;
    const prefersReducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    );
    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  // Đồng bộ hash trên URL (ví dụ đi từ Footer của trang khác về /#pricing) tới đúng mục trên LandingPage.
  useEffect(() => {
    if (isSignedIn || !hash) return;
    const targetId = hash.slice(1);
    if (!SECTION_IDS.includes(targetId as (typeof SECTION_IDS)[number])) return;

    scrollLockUntilRef.current = Date.now() + 850;
    setActiveSection(targetId);
    scrollToSection(targetId);
  }, [hash, locationKey, isSignedIn]);

  const handleNavSelect = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    scrollLockUntilRef.current = Date.now() + 850;
    setActiveSection(id);

    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${id}`);
      scrollToSection(id);
    }
  };

  // Đã đăng nhập thì vào thẳng danh sách dự án; token hết hạn sẽ được AuthSessionListener đưa về /login.
  if (isSignedIn) return <Navigate to="/projects" replace />;

  const hasPackages = Array.isArray(publicPackages) && publicPackages.length > 0;
  const freePkg = publicPackages?.find((p) => p.code.toUpperCase() === 'FREE');
  const plusPkg = publicPackages?.find((p) => p.code.toUpperCase() === 'PLUS');
  const proPkg = publicPackages?.find((p) => p.code.toUpperCase() === 'PRO');

  const isPlusPaused = hasPackages && !plusPkg;
  const isProPaused = hasPackages && !proPkg;

  const formatCycleText = (cycle?: string) => {
    if (!cycle) return t('tháng', 'month');
    const c = cycle.toUpperCase();
    if (c === 'WEEKLY') return t('tuần', 'week');
    if (c === 'YEARLY') return t('năm', 'year');
    return t('tháng', 'month');
  };

  const formatResetCycleText = (resetCycle?: string) => {
    const r = (resetCycle || 'WEEKLY').toUpperCase();
    if (r === 'DAILY') return t('hàng ngày', 'daily');
    if (r === 'MONTHLY') return t('hàng tháng', 'monthly');
    return t('hàng tuần', 'weekly');
  };

  const pricingTiers = [
    {
      tier: 'FREE' as const,
      label: t('Gói miễn phí (FREE)', 'Free Tier (FREE)'),
      price: freePkg ? `${freePkg.price.toLocaleString('vi-VN')}đ` : '0đ',
      cycle: formatCycleText(freePkg?.cycle ?? 'MONTHLY'),
      description: freePkg?.description ?? t('Dành cho sinh viên và dự án thử nghiệm cơ bản', 'For students and basic experimental projects'),
      features:
        freePkg?.features && freePkg.features.length > 0
          ? freePkg.features
          : [
              t(`${freePkg?.quotaLimit ?? 150} lượt gọi AI (hồi lại ${formatResetCycleText(freePkg?.resetCycle ?? 'MONTHLY')})`, `${freePkg?.quotaLimit ?? 150} AI credits (resets ${formatResetCycleText(freePkg?.resetCycle ?? 'MONTHLY')})`),
              t(`Sinh tối đa ${freePkg?.batchConcurrency ?? 2} batch đồng thời`, `Max ${freePkg?.batchConcurrency ?? 2} concurrent batches`),
              t('Sinh Business Rule, Test Plan, Test Case & Unit Test cơ bản', 'Core Business Rule, Test Plan, Test Case & Unit Test generation'),
            ],
      ctaText: t('Bắt đầu miễn phí', 'Start for free'),
      ctaClass: 'btn btn-secondary w-full justify-center text-sm',
      paused: false,
      recommended: false,
    },
    {
      tier: 'PLUS' as const,
      label: t('Gói tiêu chuẩn (PLUS)', 'Standard (PLUS)'),
      price: plusPkg ? `${plusPkg.price.toLocaleString('vi-VN')}đ` : '40.000đ',
      cycle: formatCycleText(plusPkg?.cycle ?? 'MONTHLY'),
      description: plusPkg?.description ?? t('Dành cho nhóm phát triển mở rộng / dự án sprint nước rút', 'For scaling dev teams / sprint projects'),
      features:
        plusPkg?.features && plusPkg.features.length > 0
          ? plusPkg.features
          : [
              t(`${plusPkg?.quotaLimit ?? 600} lượt gọi AI (hồi lại ${formatResetCycleText(plusPkg?.resetCycle ?? 'MONTHLY')})`, `${plusPkg?.quotaLimit ?? 600} AI credits (resets ${formatResetCycleText(plusPkg?.resetCycle ?? 'MONTHLY')})`),
              t(`Sinh tối đa ${plusPkg?.batchConcurrency ?? 4} batch đồng thời`, `Max ${plusPkg?.batchConcurrency ?? 4} concurrent batches`),
              t('Độ ưu tiên xử lý cao hơn gói Free', 'Higher priority queue than Free'),
            ],
      ctaText: t('Đăng ký gói PLUS', 'Choose PLUS'),
      ctaClass: 'btn btn-tier w-full justify-center text-sm font-semibold',
      paused: isPlusPaused,
      recommended: false,
    },
    {
      tier: 'PRO' as const,
      label: t('Gói chuyên nghiệp (PRO)', 'Professional (PRO)'),
      price: proPkg ? `${proPkg.price.toLocaleString('vi-VN')}đ` : '80.000đ',
      cycle: formatCycleText(proPkg?.cycle ?? 'MONTHLY'),
      description: proPkg?.description ?? t('Toàn bộ tính năng phân tích sâu & JaCoCo Refinement', 'Full deep analysis & JaCoCo refinement features'),
      features:
        proPkg?.features && proPkg.features.length > 0
          ? proPkg.features
          : [
              t(`${proPkg?.quotaLimit ?? 1500} lượt gọi AI (hồi lại ${formatResetCycleText(proPkg?.resetCycle ?? 'MONTHLY')})`, `${proPkg?.quotaLimit ?? 1500} AI credits (resets ${formatResetCycleText(proPkg?.resetCycle ?? 'MONTHLY')})`),
              t(`Sinh tối đa ${proPkg?.batchConcurrency ?? 8} batch đồng thời`, `Max ${proPkg?.batchConcurrency ?? 8} concurrent batches`),
              t('Toàn quyền truy cập JaCoCo Coverage Refinement', 'Full access to JaCoCo Coverage Refinement'),
              t('Tạo test không giới hạn theo module', 'Unlimited generation by module'),
            ],
      ctaText: t('Đăng ký gói PRO', 'Choose PRO'),
      ctaClass: 'btn btn-tier w-full justify-center text-sm font-semibold',
      paused: isProPaused,
      recommended: true,
    },
  ];

  const steps = [
    { icon: Upload, title: t('Tải mã nguồn', 'Upload the source'), text: t('File ZIP, link GitHub public hoặc kho private từ tài khoản GitHub đã liên kết của một dự án Java Spring Boot.', 'A ZIP file, a public GitHub link or a private repository from your linked GitHub account, for a Java Spring Boot project.') },
    { icon: FileSearch, title: t('Rút Business Rule', 'Extract Business Rules'), text: t('AI đọc từng nhánh if, switch, vòng lặp trong service và viết thành quy tắc để bạn duyệt.', 'AI reads every if, switch and loop in each service and writes it up as a rule for you to review.') },
    { icon: ListChecks, title: t('Sinh Test Plan, Test Case, Unit Test', 'Generate plans, cases and unit tests'), text: t('Mỗi bước dựa trên bước trước đã duyệt, sinh ra test JUnit 5 và Mockito được biên dịch thử trong sandbox.', 'Each step builds on the one you approved, ending in JUnit 5 and Mockito tests that are compiled in a sandbox.') },
    { icon: PlayCircle, title: t('Chạy thật và đo coverage', 'Run them and measure coverage'), text: t('Test chạy trong sandbox Docker riêng, đo bằng JaCoCo; test lỗi biên dịch được AI tự sửa, test sai kết quả được liệt kê để bạn xem.', 'Tests run in an isolated Docker sandbox and are measured with JaCoCo; AI repairs tests that fail to compile, and tests with wrong results are listed for you to review.') },
  ];

  const trace = [
    { code: 'BR-066', text: t('Trùng giờ và trùng phòng thì báo lỗi', 'Same slot and same room is rejected') },
    { code: 'TP-062', text: t('Kế hoạch kiểm thử ngoại lệ', 'Exception test plan') },
    { code: 'TC-118', text: t('Hai lớp cùng phòng, cùng khung giờ', 'Two sections, same room, same slot') },
    { code: 'SectionServiceTest', text: t('Unit Test JUnit 5', 'JUnit 5 unit test') },
  ];

  const faqs = [
    {
      question: t('GreyTest hỗ trợ loại dự án nào?', 'What projects does GreyTest support?'),
      answer: t(
        'GreyTest hỗ trợ các dự án Java Spring Boot dùng Maven hoặc Gradle. Bạn có thể tải lên bằng file ZIP, link GitHub public hoặc chọn kho private từ tài khoản GitHub đã liên kết.',
        'GreyTest supports Java Spring Boot projects built with Maven or Gradle. You can upload a ZIP archive, paste a public GitHub URL, or pick a private repository from your linked GitHub account.'
      ),
    },
    {
      question: t('Grey-box khác gì với Black-box và White-box?', 'How is Grey-box different from Black-box and White-box?'),
      answer: t(
        'GreyTest đọc cấu trúc mã nguồn (AST) để tìm đủ các nhánh if, switch và vòng lặp cần kiểm, nhưng lấy kết quả mong đợi từ Business Rule do bạn duyệt. Nhờ vậy hệ thống vẫn phát hiện được lỗi khi code triển khai sai nghiệp vụ.',
        'GreyTest inspects your source AST to find every branch worth testing, while taking expected outcomes from the Business Rules you approve—so it can still catch bugs when the code itself is wrong.'
      ),
    },
    {
      question: t('Mã nguồn tải lên có được giữ an toàn không?', 'Is my uploaded source code kept safe?'),
      answer: t(
        'Mã nguồn chỉ được lưu và phân tích trong phạm vi dự án của tài khoản bạn, đồng thời quá trình biên dịch và chạy Unit Test diễn ra trong Docker sandbox cô lập.',
        'Your source code stays scoped to your account projects, and test compilation and execution run inside an isolated Docker sandbox.'
      ),
    },
    {
      question: t('Khi mã nguồn thay đổi, tôi có phải sinh lại toàn bộ test không?', 'Do I have to regenerate all tests when my code changes?'),
      answer: t(
        'Không. Khi bạn cập nhật mã nguồn mới, hệ thống so sánh thay đổi và chỉ đánh dấu, sinh lại các Business Rule, Test Plan, Test Case và Unit Test ở những phần bị ảnh hưởng.',
        'No. When you upload updated code, GreyTest compares changes and regenerates only the affected Business Rules, Test Plans, Test Cases, and Unit Tests.'
      ),
    },
    {
      question: t('Nếu Unit Test sinh ra bị lỗi biên dịch hoặc chạy fail thì sao?', 'What if a generated Unit Test fails to compile or fails assertions?'),
      answer: t(
        'Test được biên dịch và chạy thật kèm đo JaCoCo coverage trong sandbox. Test lỗi biên dịch được AI tự động sửa; test chạy sai kết quả được liệt kê rõ để bạn kiểm tra xem lỗi nằm ở mã nguồn hay ở kỳ vọng kiểm thử.',
        'Tests are compiled and executed with JaCoCo coverage in the sandbox. AI repairs compilation errors automatically, while assertion failures are listed clearly so you can tell a code bug from a test mismatch.'
      ),
    },
    {
      question: t('Gói FREE, PLUS và PRO khác nhau ở điểm nào?', 'What is the difference between FREE, PLUS, and PRO?'),
      answer: t(
        'Gói FREE giúp bạn trải nghiệm miễn phí quy trình sinh test cốt lõi. Gói PLUS và PRO mở rộng hạn mức lượt gọi AI, tăng số batch chạy song song và bổ sung vòng lặp JaCoCo Refinement (PRO), hỗ trợ nâng cấp qua VNPay.',
        'FREE lets you try the core workflow at no cost. PLUS and PRO increase AI credit limits and concurrent batch generation, with PRO adding JaCoCo Coverage Refinement—upgradable via VNPay.'
      ),
    },
  ];

  const navItems = [
    { id: 'how-it-works', label: t('Cách hoạt động', 'How it works') },
    { id: 'grey-box', label: 'Grey-box' },
    { id: 'traceability', label: t('Truy vết', 'Traceability') },
    { id: 'pricing', label: t('Bảng giá', 'Pricing') },
    { id: 'faq', label: t('Hỏi đáp', 'FAQ') },
  ];

  return (
    <div className="min-h-[100dvh] bg-neutral-primary text-body">
      <header className="landing-nav" data-scrolled={isScrolled ? 'true' : undefined}>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-8">
          <Link to="/" aria-label="GreyTest" className="rounded-control"><BrandMark size={28} withWordmark /></Link>
          <LandingSectionNav
            items={navItems}
            activeSection={activeSection}
            ariaLabel={t('Mục trên trang', 'On this page')}
            onSelect={handleNavSelect}
          />
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/login" className="btn btn-ghost hidden sm:inline-flex">{t('Đăng nhập', 'Sign in')}</Link>
            <Link to="/register" className="btn btn-brand text-xs sm:text-sm px-3 sm:px-4">{t('Dùng thử', 'Get started')}</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <svg viewBox="0 0 480 300" fill="none" aria-hidden="true" className="landing-hero-mark">
            <path d="M370 50A140 140 0 1 0 410 150H300" style={{ stroke: 'var(--band-mark)' }} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="370" cy="50" r="22" style={{ fill: 'var(--accent)' }} />
            <circle cx="130" cy="150" r="22" style={{ fill: 'var(--band-dot)' }} />
            <circle cx="300" cy="150" r="22" style={{ fill: 'var(--on-band)' }} />
          </svg>
          <div className="relative mx-auto grid max-w-[1400px] gap-10 px-4 pb-20 pt-16 sm:px-8 xl:gap-14 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-center lg:pt-24">
            <div className="animate-fade-in-up">
              <h1 className="landing-title">{t('Test sinh ra từ chính mã nguồn', 'Tests that come from your own code')}</h1>
              <p className="landing-lead mt-5 max-w-xl text-lg leading-relaxed">
                {t('GreyTest đọc service Spring Boot và sinh test truy vết được tới từng nhánh code.', 'GreyTest reads your Spring Boot services and generates tests you can trace back to every branch.')}
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link to="/register" className="btn btn-brand landing-cta justify-center">
                  <Upload size={18} aria-hidden="true" />{t('Tải dự án đầu tiên', 'Upload your first project')}
                </Link>
                <Link to="/login" className="btn btn-band landing-cta justify-center">{t('Đăng nhập', 'Sign in')}</Link>
              </div>
            </div>
            <div className="animate-fade-in-up delay-2">
              <CodeBlock code={SAMPLE_SOURCE} startLine={SAMPLE_START}
                title="SectionService.assertNoResourceConflict" meta="IF-2 L143-144"
                highlight={(line) => line === 143 || line === 144} bodyClassName="max-h-[460px]"
                ariaLabel={t('Ví dụ mã nguồn service', 'Example service code')} />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 py-20 sm:px-8">
          <h2 className="landing-h2">{t('Từ mã nguồn tới test chạy thử', 'From source code to tests you can run')}</h2>
          <p className="mt-3 max-w-2xl text-base text-body">{t('Bạn duyệt ở mỗi bước, nên AI không tự ý đổi ý nghĩa nghiệp vụ của dự án.', 'You approve every step, so AI never quietly changes what your business logic means.')}</p>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="landing-step">
                <span className="flex items-center gap-3">
                  <span className="landing-step-icon"><step.icon size={18} aria-hidden="true" /></span>
                  <span className="font-mono text-xs text-body-subtle">{String(index + 1).padStart(2, '0')}</span>
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-heading">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-body">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="grey-box" className="landing-band-soft scroll-mt-20">
          <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
            <div>
              <h2 className="landing-h2">{t('Grey-box: nhìn vào mã, kiểm theo hành vi', 'Grey-box: read the code, test the behaviour')}</h2>
              <p className="mt-4 text-base leading-relaxed text-body">
                {t('Black-box không biết code có những nhánh nào. White-box lại lấy chính code làm đáp án, nên code sai thì test cũng sai theo. GreyTest dùng mã nguồn để tìm đủ các nhánh cần kiểm, còn kết quả đúng lấy từ Business Rule bạn đã duyệt.',
                  'Black-box testing cannot see which branches exist. White-box testing takes the code itself as the answer, so wrong code gets wrong tests. GreyTest uses the source to find every branch worth testing, and takes the expected result from the Business Rules you approved.')}
              </p>
            </div>
            <ul className="grid min-w-0 gap-3 self-center">
              {[
                t('Mỗi Business Rule gắn với một nhánh cụ thể và số dòng trong file.', 'Every Business Rule points at a specific branch and line range.'),
                t('Test Case giữ nguyên dữ liệu và kết quả bạn duyệt, kể cả khi code hiện tại làm khác.', 'Test Cases keep the data and results you approved, even when current code disagrees.'),
                t('Khi mã nguồn đổi, chỉ phần bị ảnh hưởng được sinh lại.', 'When the source changes, only the affected parts are regenerated.'),
              ].map((item) => (
                <li key={item} className="landing-point 2xl:whitespace-nowrap"><Check size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-fg-success-strong" />{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="traceability" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 py-20 sm:px-8">
          <h2 className="landing-h2">{t('Truy vết từ quy tắc tới từng test', 'Trace every rule down to a test')}</h2>
          <p className="mt-3 max-w-2xl text-base text-body">{t('Một ví dụ thật từ dự án đăng ký học phần dùng để thử nghiệm.', 'A real example from the course registration project used in evaluation.')}</p>
          <ol className="landing-trace">
            {trace.map((item, index) => (
              <li key={item.code} className="landing-trace-item">
                <span className="font-mono text-sm font-semibold text-heading">{item.code}</span>
                <span className="text-sm text-body">{item.text}</span>
                {index < trace.length - 1 && <ArrowRight size={18} aria-hidden="true" className="landing-trace-arrow" />}
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" aria-labelledby="landing-pricing-title" className="landing-band-soft scroll-mt-20">
          <div className="mx-auto max-w-[1400px] px-4 py-20 sm:px-8">
            <h2 id="landing-pricing-title" className="landing-h2">{t('Các gói dịch vụ GreyTest', 'GreyTest plans')}</h2>
            <p className="mt-3 max-w-2xl text-base text-body">
              {t('Bắt đầu miễn phí với gói FREE, nâng cấp lên PLUS hoặc PRO qua VNPay khi cần thêm lượt gọi AI và xử lý song song.', 'Start free with the FREE plan, then upgrade to PLUS or PRO via VNPay when you need more AI credits and higher concurrency.')}
            </p>
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {pricingTiers.map((plan) => (
                <div
                  key={plan.tier}
                  data-tier={plan.tier}
                  className="tier-card relative flex flex-col justify-between rounded-base p-6"
                >
                  {plan.recommended && (
                    <Tag variant="status" tone="warning" icon={Sparkles} className="absolute -top-2.5 right-4">
                      {t('Khuyên dùng', 'Recommended')}
                    </Tag>
                  )}
                  <div>
                    <span className={`inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold ${TIER_STYLE[plan.tier].tag}`}>
                      {plan.label}
                    </span>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="font-display text-3xl font-bold text-heading">{plan.price}</span>
                      <span className="text-sm text-body-subtle">/{plan.cycle}</span>
                    </div>
                    <p className="mt-2 text-sm text-body-subtle">{plan.description}</p>
                    <ul className="mt-5 space-y-2.5 text-sm text-body">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check size={16} aria-hidden="true" className={`${TIER_STYLE[plan.tier].check} mt-0.5 shrink-0`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-6 border-t border-border-default-subtle pt-4">
                    {plan.paused ? (
                      <button type="button" disabled className="btn w-full justify-center bg-neutral-secondary text-sm text-body-subtle cursor-default">
                        {t('Tạm dừng đăng ký', 'Paused')}
                      </button>
                    ) : (
                      <Link to="/register" className={plan.ctaClass}>
                        {plan.ctaText}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" aria-labelledby="landing-faq-title" className="mx-auto max-w-[1400px] scroll-mt-20 px-4 py-20 sm:px-8">
          <h2 id="landing-faq-title" className="landing-h2">{t('Câu hỏi thường gặp', 'Frequently asked questions')}</h2>
          <p className="mt-3 max-w-2xl text-base text-body">
            {t('Một số thắc mắc phổ biến trước khi bắt đầu dùng GreyTest cho dự án Spring Boot của bạn.', 'Common questions before getting started with GreyTest on your Spring Boot project.')}
          </p>
          <div className="mt-10 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              const panelId = `landing-faq-panel-${idx}`;
              return (
                <div
                  key={item.question}
                  className={`overflow-hidden rounded-base border bg-neutral-primary-soft transition-all duration-200 ${
                    isOpen
                      ? 'border-border-brand-subtle shadow-md ring-1 ring-border-brand-subtle/60'
                      : 'border-border-default shadow-xs hover:border-border-default-strong hover:shadow-sm'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-neutral-secondary-soft/60"
                  >
                    <span className="flex items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-colors ${
                          isOpen
                            ? 'bg-brand-softer text-fg-brand-strong'
                            : 'bg-neutral-secondary text-body-subtle'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className={`text-sm font-semibold transition-colors sm:text-base ${isOpen ? 'text-fg-brand-strong' : 'text-heading'}`}>
                        {item.question}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen
                          ? 'bg-brand-softer text-fg-brand-strong'
                          : 'bg-neutral-secondary-soft text-body-subtle'
                      }`}
                    >
                      <ChevronDown
                        size={16}
                        className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="border-t border-border-default-subtle/70 px-5 pb-5 pt-3.5 text-sm leading-relaxed text-body sm:pl-[62px]"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="landing-hero">
          <div className="relative mx-auto flex max-w-[1400px] flex-col sm:flex-row items-start sm:items-center justify-between gap-6 px-4 py-16 sm:px-8">
            <div className="max-w-xl">
              <h2 className="landing-h2 landing-on-band">{t('Thử với dự án Spring Boot của bạn', 'Try it on your Spring Boot project')}</h2>
              <p className="mt-2 text-base landing-on-band">{t('Đăng ký bằng email, Google hoặc GitHub. Dùng miễn phí với gói FREE, nâng cấp PLUS, PRO qua VNPay khi cần thêm lượt.', 'Sign up with email, Google or GitHub. Start free, then upgrade to PLUS or PRO via VNPay when you need more requests.')}</p>
            </div>
            <Link to="/register" className="btn btn-brand landing-cta justify-center w-full sm:w-auto shrink-0">
              <GitBranch size={18} aria-hidden="true" />{t('Bắt đầu với ZIP hoặc GitHub', 'Start with ZIP or GitHub')}
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter maxWidth="wide" />
    </div>
  );
}
