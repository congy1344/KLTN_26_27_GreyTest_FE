import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCode2,
  GitBranch,
  HelpCircle,
  Play,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  LegalDocumentLayout,
  type LegalHighlight,
  type LegalSection,
} from '../components/LegalDocumentLayout';
import { useLanguage } from '../../../shared/i18n/language';

/** Trang Hướng dẫn & Trợ giúp GreyTest độc lập — dùng chung bố cục tài liệu thân thiện với quy trình 7 bước và FAQ. */
export function HelpPage() {
  const { t } = useLanguage();

  const highlights: LegalHighlight[] = [
    {
      icon: BookOpen,
      title: t('Quy trình 7 bước trong GreyTest', '7-step GreyTest workflow'),
      description: t(
        'Đi trọn quy trình từ import source Java Spring Boot đến xuất Unit Test và báo cáo độ phủ.',
        'End-to-end flow from importing Java Spring Boot code to exporting Unit Tests and coverage reports.'
      ),
    },
    {
      icon: Sparkles,
      title: t('Con người kiểm soát (HITL)', 'Human-in-the-Loop control'),
      description: t(
        'Bạn luôn rà soát, chỉnh sửa và duyệt Business Rules, Test Plan, Test Case trước khi chuyển tiếp.',
        'You always review, edit, and approve Business Rules, Test Plans, and Test Cases before advancing.'
      ),
    },
    {
      icon: Play,
      title: t('Chạy kiểm chứng thực tế', 'Real execution verification'),
      description: t(
        'Biên dịch và chạy test thực tế trong hộp cát cô lập kèm đo độ phủ dòng và nhánh.',
        'Compiles and executes generated tests inside an isolated sandbox with real line and branch coverage.'
      ),
    },
  ];

  const sections: LegalSection[] = [
    {
      id: 'step-import',
      icon: Upload,
      shortLabel: t('Tạo & Cập nhật Dự án', 'Create & Update Project'),
      title: t('1. Tạo & Cập nhật Dự án', '1. Create & Update Project'),
      summary: t(
        'Đưa mã nguồn Java Spring Boot (Java 8–21) vào hệ thống nhanh chóng và cập nhật thông minh khi code thay đổi.',
        'Import Java Spring Boot (Java 8–21) source code easily and re-sync cleanly whenever code evolves.'
      ),
      points: [
        {
          label: t('3 cách import mã nguồn', 'Three ways to import'),
          detail: t(
            'Hỗ trợ tải lên file ZIP, dán link GitHub public hoặc kết nối tài khoản GitHub (OAuth) để chọn trực tiếp repository (kể cả private).',
            'Upload a ZIP archive, paste a public GitHub URL, or connect GitHub OAuth to import private/public repositories.'
          ),
        },
        {
          label: t('Cập nhật source bằng AST diff', 'Incremental AST diff updates'),
          detail: t(
            'Khi mã nguồn thay đổi, tính năng Cập nhật source so sánh sự khác biệt ở mức cây cú pháp AST và chỉ sinh lại phần bị ảnh hưởng.',
            'When source code changes, Source Update runs an AST diff to regenerate only impacted artifacts.'
          ),
        },
      ],
    },
    {
      id: 'step-ast',
      icon: FileCode2,
      shortLabel: t('Phân tích Tĩnh (AST)', 'Static Analysis (AST)'),
      title: t('2. Phân tích Tĩnh (Static Analysis)', '2. Static Analysis (AST)'),
      summary: t(
        'Tự động lập bản đồ cấu trúc dự án làm ngữ cảnh chính xác trước khi AI phân tích nghiệp vụ.',
        'Automatically maps project structure to ground AI analysis in real Spring Boot components.'
      ),
      points: [
        {
          label: t('Quét cấu trúc toàn dự án', 'Full project AST scan'),
          detail: t(
            'JavaParser quét cây cú pháp AST trên toàn bộ dự án (kể cả đa module) để trích xuất Controllers, Services, Repositories, Entities, REST Endpoints và phụ thuộc.',
            'JavaParser scans single or multi-module projects to extract Controllers, Services, Repositories, Entities, REST Endpoints, and dependencies.'
          ),
        },
        {
          label: t('Tận dụng test sẵn có', 'Existing Test Context'),
          detail: t(
            'Các file test trong src/test/java được đọc làm ngữ cảnh tham khảo (Existing Test Context) mà không làm sai lệch số liệu lớp production.',
            'Existing tests under src/test/java are analyzed as reference context without inflating production code metrics.'
          ),
        },
      ],
    },
    {
      id: 'step-rules',
      icon: Sparkles,
      shortLabel: t('Business Rules & HITL', 'Business Rules & HITL'),
      title: t('3. Business Rules & Human-in-the-Loop', '3. Business Rules & Human-in-the-Loop'),
      summary: t(
        'Biến từng nhánh logic trong Service method thành quy tắc nghiệp vụ rõ ràng để bạn kiểm duyệt trước.',
        'Turns Service method branches into clear business rules for your review before test design.'
      ),
      points: [
        {
          label: t('Trích xuất bám sát code', 'Code-grounded rule extraction'),
          detail: t(
            'Hệ thống trích xuất quy tắc nghiệp vụ gắn với từng nhánh logic của Service method hoặc rà soát rule do bạn tự nhập.',
            'Extracts business rules tied directly to Service method branches or reviews rules authored manually.'
          ),
        },
        {
          label: t('Phê duyệt thủ công (Approve)', 'Mandatory human approval'),
          detail: t(
            'GreyTest không bỏ qua bước xác nhận của con người: bạn chỉnh sửa và duyệt Business Rules trước khi bước sang sinh Test Plan.',
            'Human-in-the-Loop approval lets you inspect, edit, and approve Business Rules before generating Test Plans.'
          ),
        },
      ],
    },
    {
      id: 'step-plan-case',
      icon: BookOpen,
      shortLabel: t('Test Plan & Test Case', 'Test Plan & Test Case'),
      title: t('4. Sinh Test Plan & Test Case 8 trường', '4. Generate Test Plans & 8-Field Test Cases'),
      summary: t(
        'Chuyển các Business Rules đã duyệt thành kế hoạch kiểm thử có cấu trúc và bộ Test Case chi tiết.',
        'Transforms approved rules into structured Test Plans and standardized Test Cases.'
      ),
      points: [
        {
          label: t('Test Plan 4 nhóm tình huống', 'Four scenario categories'),
          detail: t(
            'Từ Business Rules đã duyệt, AI lập Test Plan bao phủ Happy Path, Boundary, Exception và Edge Case.',
            'Builds Test Plans covering Happy Path, Boundary, Exception, and Edge Case scenarios from approved rules.'
          ),
        },
        {
          label: t('Test Case chuẩn 8 trường', 'Standardized 8-field Test Cases'),
          detail: t(
            'Sinh Test Case đầy đủ 8 trường (Test ID, Test Type, Description, Preconditions, Test Data, Expected Result, Priority, Trace Source) để bạn sửa tay trước khi duyệt.',
            'Produces 8-field Test Cases (Test ID, Test Type, Description, Preconditions, Test Data, Expected Result, Priority, Trace Source) editable prior to approval.'
          ),
        },
      ],
    },
    {
      id: 'step-sandbox',
      icon: Play,
      shortLabel: t('Unit Test & Sandbox', 'Unit Tests & Sandbox'),
      title: t('5. Unit Test & Chạy thật trong Docker Sandbox', '5. Unit Tests & Isolated Docker Sandbox'),
      summary: t(
        'Sinh mã JUnit 5 + Mockito sạch, tự kiểm tra biên dịch và chạy thật trong môi trường cô lập.',
        'Generates JUnit 5 + Mockito code, verifies compilation, and runs Maven/Gradle in an isolated sandbox.'
      ),
      points: [
        {
          label: t('Sinh code chuẩn JUnit 5 + Mockito', 'JUnit 5 + Mockito generation'),
          detail: t(
            'Ưu tiên cải thiện hoặc bổ sung vào file test có sẵn nếu phù hợp, tự kiểm tra biên dịch và sửa lỗi cú pháp khi cần.',
            'Supplements existing test files when appropriate, verifies compilation, and repairs syntax issues automatically.'
          ),
        },
        {
          label: t('Chạy thực tế trong Docker Sandbox ngắt mạng', 'Air-gapped execution'),
          detail: t(
            'Chạy Maven/Gradle thực tế trong Docker Sandbox ngắt mạng; riêng lỗi sai kết quả assertion được giữ nguyên để không che mất lỗi nghiệp vụ thật.',
            'Runs builds inside a network-isolated Docker Sandbox; assertion mismatches are intentionally preserved so real production bugs stay visible.'
          ),
        },
      ],
    },
    {
      id: 'step-coverage',
      icon: CheckCircle2,
      shortLabel: t('Độ phủ & Refinement', 'Coverage & Refinement'),
      title: t('6. Đo phủ JaCoCo & Coverage Refinement', '6. JaCoCo Coverage & Refinement Loop'),
      summary: t(
        'Đo độ phủ thực tế từ báo cáo JaCoCo và tự động gợi ý Test Case bù vào các nhánh còn sót.',
        'Measures real JaCoCo coverage metrics and generates targeted cases for uncovered branches.'
      ),
      points: [
        {
          label: t('Số liệu độ phủ thực tế', 'Real JaCoCo metrics'),
          detail: t(
            'Đọc báo cáo JaCoCo sau khi chạy Sandbox để hiển thị Line Coverage, Branch Coverage, Requirement Coverage và danh sách nhánh chưa được phủ.',
            'Parses Sandbox JaCoCo output into Line, Branch, and Requirement Coverage alongside exact uncovered branches.'
          ),
        },
        {
          label: t('Sinh Test Case bổ sung (Refinement)', 'Coverage Refinement loop'),
          detail: t(
            'Bấm Sinh Test Case bổ sung để AI tập trung phủ tiếp những nhánh điều kiện còn thiếu.',
            'Trigger Coverage Refinement to generate supplemental test cases targeting remaining uncovered branches.'
          ),
        },
      ],
    },
    {
      id: 'step-trace-report',
      icon: GitBranch,
      shortLabel: t('Truy vết & Báo cáo', 'Traceability & Reports'),
      title: t('7. Ma trận Truy vết & Xuất Báo cáo', '7. Traceability Matrix & Reports'),
      summary: t(
        'Đối chiếu đầy đủ từ yêu cầu nghiệp vụ đến từng file Unit Test và xuất dữ liệu phục vụ nghiệm thu.',
        'Audits end-to-end coverage links and exports runnable tests and summary reports.'
      ),
      points: [
        {
          label: t('Ma trận truy vết hai chiều', 'Bidirectional traceability'),
          detail: t(
            'Theo dõi liên kết xuyên suốt Business Rule → Test Plan → Test Case → Unit Test.',
            'Inspect linked relationships across Business Rule → Test Plan → Test Case → Unit Test.'
          ),
        },
        {
          label: t('Xuất bộ Unit Test & báo cáo', 'ZIP & report exports'),
          detail: t(
            'Tải về trọn bộ Unit Test (.zip) hoặc xuất báo cáo tổng hợp định dạng Markdown / JSON.',
            'Export generated unit tests (.zip) and download summary reports in Markdown or JSON.'
          ),
        },
      ],
    },
    {
      id: 'account-faq',
      icon: CreditCard,
      shortLabel: t('Gói dịch vụ & Hỏi đáp', 'Plans & FAQ'),
      title: t('8. Quản lý Tài khoản, Gói dịch vụ & Câu hỏi thường gặp', '8. Account, Plans & FAQ'),
      summary: t(
        'Giải đáp nhanh về phạm vi Java hỗ trợ, cách xử lý test fail trong Sandbox và hạn mức gói dịch vụ.',
        'Quick answers on Java compatibility, Sandbox test failures, credit quotas, and support.'
      ),
      points: [
        {
          label: t('Phiên bản Java và framework hỗ trợ', 'Supported Java & frameworks'),
          detail: t(
            'Tập trung cho dự án Java Spring Boot dùng Java 8–21 (parser JAVA_21) với JUnit 5 + Mockito; chưa hỗ trợ ngôn ngữ ngoài Java hay E2E UI test.',
            'Supports Java 8–21 Spring Boot projects (JAVA_21 parser) with JUnit 5 + Mockito; non-Java and E2E UI tests are out of scope.'
          ),
        },
        {
          label: t('Vì sao Sandbox giữ nguyên lỗi assertion?', 'Why Sandbox preserves assertion failures'),
          detail: t(
            'Khi test đã biên dịch đúng nhưng kết quả code production khác Test Case đã duyệt, đó có thể là lỗi nghiệp vụ thật nên GreyTest giữ lại để bạn đối chiếu.',
            'When a compiled test disagrees with approved Test Cases at assertion time, it may indicate a real production bug that GreyTest leaves visible for inspection.'
          ),
        },
        {
          label: t('Hạn mức AI, thanh toán VNPay & phản hồi', 'AI quotas, VNPay & feedback'),
          detail: t(
            'Cung cấp gói FREE (150 lượt), PLUS (600 lượt) và PRO (1.500 lượt) hồi theo chu kỳ; xem hạn mức, nâng cấp qua VNPay và gửi báo lỗi tại trang Cài đặt.',
            'Includes FREE (150), PLUS (600), and PRO (1,500) periodic credit quotas; manage plans via VNPay and submit feedback directly in Settings.'
          ),
        },
      ],
    },
  ];

  return (
    <LegalDocumentLayout
      badgeIcon={HelpCircle}
      badgeLabel={t('Tài liệu hướng dẫn sử dụng', 'User Guide & Help')}
      title={t('Hướng dẫn & Trợ giúp GreyTest', 'GreyTest Guide & Help')}
      subtitle={t(
        'GreyTest là hệ thống AI QA Agent theo hướng Grey-box dành cho dự án Java Spring Boot, kết hợp phân tích tĩnh mã nguồn (AST), quy tắc nghiệp vụ do người dùng duyệt (Human-in-the-Loop) và kiểm chứng chạy test thật trong Docker Sandbox cô lập.',
        'GreyTest is a Grey-box AI QA Agent for Java Spring Boot projects combining static AST analysis, Human-in-the-Loop business rule approval, and real execution inside an isolated Docker Sandbox.'
      )}
      heroActions={[
        {
          to: '/projects/new',
          label: t('Bắt đầu tạo dự án', 'Create a Project'),
          primary: true,
        },
        {
          to: '/settings?tab=feedback',
          label: t('Gửi phản hồi / Báo lỗi', 'Submit Feedback'),
        },
      ]}
      highlights={highlights}
      sections={sections}
      relatedLinks={[
        {
          to: '/terms',
          label: t('Xem Điều khoản sử dụng', 'View Terms of Use'),
        },
        {
          to: '/privacy',
          label: t('Xem Chính sách bảo mật', 'View Privacy Policy'),
        },
      ]}
    />
  );
}
