import {
  Box,
  Database,
  Globe,
  HardDrive,
  KeyRound,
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

/** Trang Chính sách bảo mật GreyTest — mô tả rõ ràng, dễ hiểu cách bảo vệ tài khoản và mã nguồn của người dùng. */
export function PrivacyPage() {
  const { t } = useLanguage();

  const highlights: LegalHighlight[] = [
    {
      icon: Lock,
      title: t('Mã nguồn riêng tư', 'Private source code'),
      description: t(
        'Chỉ chủ dự án mới có quyền truy cập; quản trị viên không thể xem tùy tiện.',
        'Only project owners have access; administrators cannot view code arbitrarily.'
      ),
    },
    {
      icon: ShieldCheck,
      title: t('Bảo vệ & Xử lý cô lập', 'Protected & isolated'),
      description: t(
        'Dữ liệu được mã hóa khi lưu trữ và kiểm thử trong môi trường cô lập an toàn.',
        'Data is encrypted at rest and tests execute inside an isolated environment.'
      ),
    },
    {
      icon: UserCheck,
      title: t('Toàn quyền kiểm soát', 'Full control'),
      description: t(
        'Bạn có thể tải về kết quả hoặc xóa hoàn toàn dự án bất cứ lúc nào.',
        'Export generated artifacts or permanently delete your projects at any time.'
      ),
    },
  ];

  const sections: LegalSection[] = [
    {
      id: 'data-collected',
      icon: Database,
      shortLabel: t('Dữ liệu thu thập', 'Data Collected'),
      title: t('1. Dữ liệu hệ thống thu thập', '1. Data We Collect & Store'),
      summary: t(
        'GreyTest chỉ lưu trữ những thông tin cần thiết để quản lý tài khoản và phân tích mã nguồn Java Spring Boot.',
        'GreyTest stores only the data required to manage your account and analyze Java Spring Boot projects.'
      ),
      points: [
        {
          label: t('Thông tin tài khoản', 'Account profile'),
          detail: t(
            'Họ tên, email, vai trò, gói dịch vụ đang dùng và số điện thoại, ngày sinh, giới tính nếu bạn tự bổ sung.',
            'Name, email, role, active subscription plan, plus optional phone, birth date, or gender.'
          ),
        },
        {
          label: t('Mã nguồn & kết quả kiểm thử', 'Source code & QA artifacts'),
          detail: t(
            'Dự án Java Spring Boot bạn tải lên cùng các Business Rules, Test Plan, Test Case, Unit Test và báo cáo độ phủ Coverage.',
            'Uploaded Java Spring Boot code together with generated Business Rules, Test Plans, Test Cases, Unit Tests, and Coverage reports.'
          ),
        },
      ],
    },
    {
      id: 'account-auth',
      icon: KeyRound,
      shortLabel: t('Tài khoản & Đăng nhập', 'Account & Login'),
      title: t('2. Bảo vệ tài khoản & Đăng nhập', '2. Account & Sign-In Protection'),
      summary: t(
        'Thông tin đăng nhập của bạn được bảo vệ trước nguy cơ dò mật khẩu và truy cập trái phép.',
        'Your login credentials are protected against password guessing and unauthorized access.'
      ),
      points: [
        {
          label: t('Mật khẩu không lưu dạng thô', 'Protected passwords'),
          detail: t(
            'Mật khẩu được mã hóa một chiều trước khi lưu, không ai có thể đọc ngược lại.',
            'Passwords are encrypted before storage and can never be read back in plain text.'
          ),
        },
        {
          label: t('Khóa tạm khi nhập sai nhiều lần', 'Temporary lockout safeguard'),
          detail: t(
            'Tài khoản tự động khóa tạm trong ít phút nếu phát hiện nhập sai mật khẩu liên tiếp nhiều lần.',
            'Accounts lock temporarily after repeated failed password attempts to stop unauthorized sign-ins.'
          ),
        },
        {
          label: t('Đăng nhập an toàn qua Google & GitHub', 'Google & GitHub Sign-In'),
          detail: t(
            'Hệ thống tách riêng cổng Khách hàng với Quản trị viên và chỉ liên kết tài khoản khi email đã xác thực.',
            'Maintains separate Customer and Admin portals and links OAuth accounts only with verified emails.'
          ),
        },
      ],
    },
    {
      id: 'project-privacy',
      icon: Users,
      shortLabel: t('Quyền riêng tư dự án', 'Project Privacy'),
      title: t('3. Quyền riêng tư dữ liệu dự án', '3. Project Data Privacy'),
      summary: t(
        'Dự án của bạn được tách biệt hoàn toàn khỏi người dùng khác và không bị quản trị viên xem trái phép.',
        'Your projects remain isolated from other users and cannot be viewed freely by administrators.'
      ),
      points: [
        {
          label: t('Tách biệt dữ liệu theo chủ sở hữu', 'Strict owner isolation'),
          detail: t(
            'Mọi dự án và kết quả kiểm thử đều gắn chặt với tài khoản sở hữu, chặn truy cập chéo từ người dùng khác.',
            'Every project and test artifact belongs strictly to its owner, blocking cross-account access.'
          ),
        },
        {
          label: t('Kiểm soát chặt khi hỗ trợ kỹ thuật', 'Controlled support access'),
          detail: t(
            'Quản trị viên mặc định không thể mở mã nguồn khách hàng; nếu cần kiểm tra lỗi theo yêu cầu, phải qua quy trình phê duyệt nhiều bước có giới hạn thời gian và lưu lịch sử kiểm tra.',
            'Admins cannot access customer source code by default; any requested troubleshooting requires multi-step approval with a strict time limit and audit trail.'
          ),
        },
      ],
    },
    {
      id: 'storage-encryption',
      icon: HardDrive,
      shortLabel: t('Bảo vệ dữ liệu lưu trữ', 'Storage Protection'),
      title: t('4. Bảo vệ dữ liệu khi lưu trữ', '4. Protection at Rest'),
      summary: t(
        'Mã nguồn và tài liệu dự án được bảo vệ nhiều lớp ngay cả khi lưu trữ trên máy chủ.',
        'Project source code and artifacts are safeguarded with encryption and access controls at rest.'
      ),
      points: [
        {
          label: t('Mã hóa dữ liệu lưu trữ', 'Encryption at rest'),
          detail: t(
            'Mã nguồn dự án được bảo vệ bằng cơ chế mã hóa riêng biệt cho từng dự án khi bật lưu trữ an toàn.',
            'Project source files are protected with per-project encryption mechanisms when secure storage is enabled.'
          ),
        },
        {
          label: t('Phân tách quyền truy cập khóa', 'Separated key management'),
          detail: t(
            'Khóa bảo vệ được quản lý tách rời khỏi dữ liệu người dùng và hệ thống lưu trữ tệp nhằm giảm thiểu rủi ro nếu xảy ra sự cố hạ tầng.',
            'Protection keys are managed separately from user data and file disks to reduce exposure during infrastructure incidents.'
          ),
        },
      ],
    },
    {
      id: 'isolated-sandbox',
      icon: Box,
      shortLabel: t('Môi trường xử lý an toàn', 'Safe Processing'),
      title: t('5. Xử lý tạm & Môi trường chạy kiểm thử', '5. Ephemeral Cleanup & Isolated Runs'),
      summary: t(
        'Dữ liệu tạm được dọn dẹp tự động ngay sau khi xử lý xong và quá trình chạy kiểm thử luôn được cô lập.',
        'Temporary data is cleaned up automatically after processing and test execution remains isolated.'
      ),
      points: [
        {
          label: t('Tự xóa dữ liệu tạm ngay sau khi dùng', 'Automatic temporary cleanup'),
          detail: t(
            'Dữ liệu giải nén phục vụ phân tích chỉ tồn tại trong thời gian ngắn cần thiết và được xóa sạch ngay sau khi hoàn tất hoặc khi xuất tệp.',
            'Temporary analysis files exist only during active processing and are wiped cleanly right after completion or export.'
          ),
        },
        {
          label: t('Biên dịch và chạy kiểm thử cô lập', 'Isolated test execution'),
          detail: t(
            'Việc chạy Unit Test diễn ra trong môi trường cô lập, giới hạn tài nguyên và ngắt kết nối mạng ra bên ngoài.',
            'Unit test builds and runs occur in a resource-limited environment disconnected from external networks.'
          ),
        },
      ],
    },
    {
      id: 'ai-and-network',
      icon: Globe,
      shortLabel: t('AI & An toàn hệ thống', 'AI & Platform Safety'),
      title: t('6. Xử lý AI & An toàn hệ thống', '6. AI Processing & Platform Safety'),
      summary: t(
        'GreyTest chỉ gửi đúng phần ngữ cảnh cần thiết cho AI và chủ động phòng chống truy cập hay tệp tải lên độc hại.',
        'GreyTest sends only required context to AI providers and screens uploads and requests against abuse.'
      ),
      points: [
        {
          label: t('Truyền ngữ cảnh AI có kiểm soát', 'Scoped AI context'),
          detail: t(
            'Chỉ phần ngữ cảnh mã nguồn liên quan được gửi qua kết nối mã hóa để sinh gợi ý kiểm thử.',
            'Only relevant source context is sent over encrypted connections to generate test suggestions.'
          ),
        },
        {
          label: t('Kiểm tra tệp tải lên & lưu lượng', 'Upload & traffic protection'),
          detail: t(
            'Hệ thống kiểm tra an toàn tệp nén khi tải lên, giới hạn tần suất yêu cầu bất thường và tránh lưu đệm dữ liệu nhạy cảm trên trình duyệt.',
            'Uploaded archives are validated for safety, abnormal request spikes are throttled, and sensitive data avoids browser caching.'
          ),
        },
      ],
    },
    {
      id: 'your-rights',
      icon: UserCheck,
      shortLabel: t('Quyền của bạn', 'Your Data Rights'),
      title: t('7. Quyền của bạn đối với dữ liệu', '7. Your Data Rights'),
      summary: t(
        'Bạn giữ toàn quyền chủ động đối với tài khoản, liên kết GitHub và dữ liệu dự án trên GreyTest.',
        'You retain full control over your profile, GitHub integration, and project data inside GreyTest.'
      ),
      points: [
        {
          label: t('Chủ động quản lý tài khoản', 'Manage account settings'),
          detail: t(
            'Cập nhật hồ sơ cá nhân, đổi mật khẩu hoặc ngắt liên kết GitHub bất kỳ lúc nào tại mục Cài đặt.',
            'Update profile fields, change your password, or disconnect GitHub anytime in Settings.'
          ),
        },
        {
          label: t('Xuất hoặc xóa hoàn toàn dữ liệu', 'Export or delete anytime'),
          detail: t(
            'Tải về toàn bộ Unit Test, báo cáo kiểm thử hoặc xóa vĩnh viễn dự án của bạn khỏi hệ thống khi không còn nhu cầu.',
            'Download generated Unit Tests and reports, or permanently delete any project when no longer needed.'
          ),
        },
      ],
    },
  ];

  return (
    <LegalDocumentLayout
      badgeIcon={ShieldCheck}
      badgeLabel={t('Bảo vệ dữ liệu', 'Data Protection')}
      title={t('Chính sách bảo mật GreyTest', 'GreyTest Privacy Policy')}
      subtitle={t(
        'Giải thích rõ ràng cách GreyTest thu thập, bảo vệ, xử lý cô lập và trao lại toàn quyền kiểm soát mã nguồn Java Spring Boot cho bạn.',
        'Clear overview of how GreyTest collects, protects, isolates processing, and keeps you in full control of your Java Spring Boot code.'
      )}
      highlights={highlights}
      sections={sections}
      relatedLinks={[
        {
          to: '/terms',
          label: t('Xem Điều khoản sử dụng', 'View Terms of Use'),
        },
        {
          to: '/help',
          label: t('Xem Hướng dẫn sử dụng', 'View User Guide'),
        },
      ]}
    />
  );
}
