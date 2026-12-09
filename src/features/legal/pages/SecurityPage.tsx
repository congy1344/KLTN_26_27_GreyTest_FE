import {
  Box,
  Cpu,
  FileWarning,
  Lock,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  LegalDocumentLayout,
  type LegalHighlight,
  type LegalSection,
} from '../components/LegalDocumentLayout';
import { useLanguage } from '../../../shared/i18n/language';

/**
 * Trang An toàn & Docker Sandbox — giải thích cách GreyTest cô lập biên dịch/chạy test,
 * bảo vệ mã nguồn và giới hạn ngữ cảnh gửi cho AI.
 */
export function SecurityPage() {
  const { t } = useLanguage();

  const highlights: LegalHighlight[] = [
    {
      icon: Box,
      title: t('Docker Sandbox ngắt mạng', 'Air-gapped Docker Sandbox'),
      description: t(
        'Biên dịch và chạy Unit Test trong hộp cát riêng biệt, ngắt kết nối mạng ngoài.',
        'Compiles and executes Unit Tests inside an isolated sandbox with outbound network disabled.'
      ),
    },
    {
      icon: Cpu,
      title: t('Ngữ cảnh AI có kiểm soát', 'Scoped AI Context'),
      description: t(
        'Chỉ gửi phần ngữ cảnh mã nguồn cần thiết cho tác vụ sinh kiểm thử, luôn qua kiểm duyệt con người.',
        'Sends only relevant code context needed for test generation, gated by human review.'
      ),
    },
    {
      icon: Users,
      title: t('Cô lập theo chủ sở hữu', 'Strict Owner Isolation'),
      description: t(
        'Mỗi dự án gắn chặt với tài khoản sở hữu, không truy cập chéo giữa các người dùng.',
        'Every project stays strictly isolated to its owner account with zero cross-user access.'
      ),
    },
  ];

  const sections: LegalSection[] = [
    {
      id: 'sandbox-isolation',
      icon: Box,
      shortLabel: t('Docker Sandbox cô lập', 'Isolated Docker Sandbox'),
      title: t('1. Biên dịch & chạy kiểm thử trong Docker Sandbox', '1. Compilation & Execution in Docker Sandbox'),
      summary: t(
        'Mọi thao tác biên dịch Maven/Gradle và chạy JUnit 5 đều diễn ra trong môi trường cô lập để bảo vệ hạ tầng và giữ tính trung thực của kết quả.',
        'Every Maven/Gradle build and JUnit 5 run executes inside an isolated environment to protect infrastructure and keep results trustworthy.'
      ),
      points: [
        {
          label: t('Ngắt kết nối mạng & giới hạn tài nguyên', 'Network-isolated & resource-capped'),
          detail: t(
            'Sandbox ngắt kết nối ra Internet khi chạy test của người dùng, đồng thời giới hạn CPU, bộ nhớ và thời gian thực thi để tránh treo hoặc quá tải.',
            'The sandbox blocks external network access during user test execution and enforces strict CPU, memory, and timeout limits.'
          ),
        },
        {
          label: t('Giữ nguyên lỗi assertion để phát hiện bug thật', 'Preserve assertion failures'),
          detail: t(
            'Hệ thống chỉ tự sửa lỗi cú pháp hoặc thiếu import khi biên dịch. Nếu kết quả chạy thực tế lệch với Test Case đã duyệt, lỗi assertion được giữ nguyên để bạn kiểm tra.',
            'GreyTest only auto-repairs syntax or compilation issues. Runtime assertion mismatches against approved Test Cases remain visible so real bugs are never hidden.'
          ),
        },
      ],
    },
    {
      id: 'source-protection',
      icon: Lock,
      shortLabel: t('Bảo vệ mã nguồn', 'Source Protection'),
      title: t('2. Xử lý mã nguồn & dữ liệu tạm thời', '2. Source Code & Ephemeral Data Handling'),
      summary: t(
        'Mã nguồn đầu vào từ file ZIP hoặc GitHub được kiểm tra an toàn và dọn dẹp dữ liệu tạm ngay sau khi xử lý.',
        'Uploaded ZIP archives and GitHub imports are validated for safety and cleaned up promptly after processing.'
      ),
      points: [
        {
          label: t('Kiểm tra an toàn tệp tải lên', 'Upload & import validation'),
          detail: t(
            'Tệp nén ZIP và đường dẫn giải nén được kiểm tra để ngăn tệp độc hại, đường dẫn vượt cấp hoặc kích thước vượt ngưỡng cho phép.',
            'ZIP archives and extracted paths are checked to prevent path traversal, malformed entries, or oversized payloads.'
          ),
        },
        {
          label: t('Tự động dọn dẹp bản giải nén tạm', 'Automatic temporary cleanup'),
          detail: t(
            'Thư mục tạm phục vụ phân tích tĩnh hoặc xuất gói Unit Test được xóa sạch ngay sau khi hoàn tất phiên xử lý.',
            'Temporary directories created for static analysis or test export are wiped automatically once the operation completes.'
          ),
        },
      ],
    },
    {
      id: 'ai-boundaries',
      icon: UserCheck,
      shortLabel: t('Giới hạn AI & HITL', 'AI Boundaries & HITL'),
      title: t('3. Giới hạn ngữ cảnh AI & Kiểm duyệt Human-in-the-Loop', '3. AI Context Boundaries & Human-in-the-Loop'),
      summary: t(
        'AI chỉ đóng vai trò trợ lý sinh gợi ý dựa trên ngữ cảnh tối thiểu cần thiết, không tự quyết định kỳ vọng kiểm thử.',
        'AI acts strictly as an assistant grounded in scoped context and never finalizes test expectations on its own.'
      ),
      points: [
        {
          label: t('Truyền ngữ cảnh chọn lọc', 'Scoped context transmission'),
          detail: t(
            'Chỉ các lớp, phương thức, annotation và quan hệ liên quan trực tiếp tới yêu cầu phân tích mới được gửi tới mô hình AI qua kết nối mã hóa.',
            'Only relevant classes, methods, annotations, and relations needed for the requested task are transmitted over encrypted connections.'
          ),
        },
        {
          label: t('Phê duyệt bắt buộc trước bước tiếp theo', 'Mandatory human approval gates'),
          detail: t(
            'Người dùng luôn rà soát, chỉnh sửa và duyệt Business Rules, Test Plan và Test Case trước khi hệ thống sinh bước kế tiếp.',
            'Users review, edit, and approve Business Rules, Test Plans, and Test Cases before advancing to subsequent generation stages.'
          ),
        },
      ],
    },
    {
      id: 'owner-isolation',
      icon: ShieldCheck,
      shortLabel: t('Phân tách quyền truy cập', 'Access Isolation'),
      title: t('4. Phân tách quyền truy cập & Hỗ trợ có kiểm soát', '4. Access Isolation & Audited Support'),
      summary: t(
        'Dữ liệu dự án được cô lập theo từng tài khoản sở hữu và tách riêng cổng khách hàng với cổng quản trị.',
        'Project data is isolated per owner account, with customer and administrative portals strictly separated.'
      ),
      points: [
        {
          label: t('Chặn truy cập chéo giữa người dùng', 'No cross-account project access'),
          detail: t(
            'Mọi API dự án và kết quả kiểm thử đều kiểm tra quyền sở hữu ở tầng xử lý máy chủ trước khi trả dữ liệu.',
            'Every project and artifact endpoint verifies ownership server-side before returning any data.'
          ),
        },
        {
          label: t('Quy trình phê duyệt khi hỗ trợ kỹ thuật', 'Controlled troubleshooting approval'),
          detail: t(
            'Quản trị viên không thể xem mã nguồn khách hàng tùy tiện; mọi phiên hỗ trợ kiểm tra lỗi đều phải qua phê duyệt nhiều bước có giới hạn thời gian.',
            'Administrators cannot freely inspect user source code; troubleshooting requires explicit, time-limited approval.'
          ),
        },
      ],
    },
    {
      id: 'incident-reporting',
      icon: FileWarning,
      shortLabel: t('Báo cáo sự cố', 'Incident Reporting'),
      title: t('5. Kênh báo cáo sự cố an toàn thông tin', '5. Reporting Security Issues'),
      summary: t(
        'Nếu phát hiện lỗ hổng hoặc hành vi bất thường, hãy thông báo sớm để nhóm phát triển kiểm tra và khắc phục.',
        'If you notice a vulnerability or unexpected behaviour, report it promptly so our team can investigate and resolve it.'
      ),
      points: [
        {
          label: t('Gửi báo cáo trực tiếp trong ứng dụng', 'Report inside the app'),
          detail: t(
            'Người dùng đã đăng nhập có thể gửi báo cáo chi tiết tại mục Cài đặt → Phản hồi & Báo lỗi để được ghi nhận và theo dõi trạng thái xử lý.',
            'Signed-in users can submit reports directly under Settings → Feedback for tracked review and resolution.'
          ),
        },
        {
          label: t('Lưu ý bảo mật khi mô tả sự cố', 'Keep sensitive secrets out of reports'),
          detail: t(
            'Không đính kèm mật khẩu, mã OTP hoặc token cá nhân trong nội dung phản hồi; chỉ cung cấp mã dự án, bước thực hiện và thông báo lỗi.',
            'Never include passwords, OTPs, or personal tokens in reports—share only the project context, steps to reproduce, and error messages.'
          ),
        },
      ],
    },
  ];

  return (
    <LegalDocumentLayout
      badgeIcon={ShieldCheck}
      badgeLabel={t('An toàn & Sandbox', 'Security & Sandbox')}
      title={t('An toàn dữ liệu & Docker Sandbox', 'Security & Isolated Sandbox')}
      subtitle={t(
        'Tổng quan cách GreyTest cô lập quá trình biên dịch/chạy Unit Test, bảo vệ mã nguồn Java Spring Boot và kiểm soát quyền truy cập.',
        'Overview of how GreyTest isolates Unit Test execution, protects Java Spring Boot source code, and enforces strict access boundaries.'
      )}
      highlights={highlights}
      sections={sections}
      relatedLinks={[
        {
          to: '/privacy',
          label: t('Xem Chính sách bảo mật', 'View Privacy Policy'),
        },
        {
          to: '/terms',
          label: t('Xem Điều khoản sử dụng', 'View Terms of Use'),
        },
        {
          to: '/contact',
          label: t('Liên hệ & Hỗ trợ', 'Contact & Support'),
        },
      ]}
    />
  );
}
