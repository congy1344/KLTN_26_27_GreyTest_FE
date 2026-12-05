import { CheckCircle2, Code2, CreditCard, FileText, LifeBuoy, ShieldAlert } from 'lucide-react';
import {
  LegalDocumentLayout,
  type LegalHighlight,
  type LegalSection,
} from '../components/LegalDocumentLayout';
import { useLanguage } from '../../../shared/i18n/language';

/** Trang Điều khoản sử dụng hệ thống GreyTest — trình bày thân thiện, bám sát phạm vi và cơ chế vận hành thực tế. */
export function TermsPage() {
  const { t } = useLanguage();

  const highlights: LegalHighlight[] = [
    {
      icon: Code2,
      title: t('Hỗ trợ Java Spring Boot', 'Java Spring Boot focus'),
      description: t(
        'Phân tích Java 8–21, sinh JUnit 5 + Mockito và đo độ phủ JaCoCo.',
        'Analyzes Java 8–21 projects, generates JUnit 5 + Mockito tests, and measures JaCoCo coverage.'
      ),
    },
    {
      icon: CheckCircle2,
      title: t('Bạn duyệt kết quả AI', 'Human-in-the-Loop'),
      description: t(
        'Bạn luôn kiểm tra, chỉnh sửa và phê duyệt trước khi sử dụng thực tế.',
        'You always inspect, edit, and approve AI outputs before production use.'
      ),
    },
    {
      icon: CreditCard,
      title: t('Hạn mức & hỗ trợ rõ ràng', 'Clear quotas & support'),
      description: t(
        'Nâng cấp qua VNPay kèm hóa đơn và gửi báo lỗi ngay trong Cài đặt.',
        'Upgrade via VNPay with invoice history and report issues directly in Settings.'
      ),
    },
  ];

  const sections: LegalSection[] = [
    {
      id: 'technical-scope',
      icon: Code2,
      shortLabel: t('Phạm vi kỹ thuật', 'Technical Scope'),
      title: t('1. Phạm vi kỹ thuật hỗ trợ', '1. Supported Technical Scope'),
      summary: t(
        'GreyTest tập trung chuyên sâu cho quy trình kiểm thử đơn vị trên hệ sinh thái Java Spring Boot.',
        'GreyTest focuses specifically on unit testing workflows for the Java Spring Boot ecosystem.'
      ),
      points: [
        {
          label: t('Ngôn ngữ & công nghệ hỗ trợ', 'Supported stack'),
          detail: t(
            'Phân tích tĩnh mã nguồn Java 8–21 (cấu hình JavaParser JAVA_21) trên dự án Java Spring Boot, sinh Unit Test chuẩn JUnit 5 + Mockito và đo độ phủ JaCoCo trong Docker Sandbox cô lập.',
            'Static AST analysis for Java 8–21 Spring Boot projects (JavaParser JAVA_21), generating JUnit 5 + Mockito unit tests with JaCoCo coverage inside an isolated Docker Sandbox.'
          ),
        },
        {
          label: t('Giới hạn phạm vi', 'Out of scope'),
          detail: t(
            'Hệ thống chưa hỗ trợ các ngôn ngữ ngoài Java, framework ngoài Spring Boot hoặc kiểm thử giao diện E2E/UI tự động.',
            'Non-Java languages, non-Spring frameworks, and automated E2E/UI browser testing are outside the supported scope.'
          ),
        },
      ],
    },
    {
      id: 'user-responsibilities',
      icon: CheckCircle2,
      shortLabel: t('Trách nhiệm & Duyệt AI', 'Responsibilities & Review'),
      title: t('2. Trách nhiệm người dùng & Cơ chế Human-in-the-Loop', '2. User Responsibilities & Human-in-the-Loop'),
      summary: t(
        'Bạn giữ vai trò quyết định cuối cùng đối với mã nguồn tải lên và chất lượng artifact trước khi áp dụng.',
        'You remain responsible for uploaded code rights and final approval of generated test artifacts.'
      ),
      points: [
        {
          label: t('Quyền hợp pháp với mã nguồn', 'Lawful source code rights'),
          detail: t(
            'Đảm bảo quyền sở hữu hoặc quyền sử dụng hợp lệ đối với mã nguồn tải lên (ZIP hoặc GitHub), không tải lên mã độc hay tệp nén độc hại.',
            'Ensure lawful ownership or usage rights for uploaded ZIP/GitHub code, without uploading malware or malicious archives.'
          ),
        },
        {
          label: t('Rà soát trước khi sử dụng (Human-in-the-Loop)', 'Human-in-the-Loop review'),
          detail: t(
            'Kết quả do AI sinh ra (Business Rules, Test Plan, Test Case, Unit Test) mang tính hỗ trợ; người dùng cần rà soát, chỉnh sửa và phê duyệt trước khi đưa vào dự án thực tế.',
            'AI-generated Business Rules, Test Plans, Test Cases, and Unit Tests are assistive outputs requiring human inspection and approval before production use.'
          ),
        },
      ],
    },
    {
      id: 'accounts-security',
      icon: ShieldAlert,
      shortLabel: t('Tài khoản & Bảo mật', 'Accounts & Security'),
      title: t('3. Tài khoản, Bảo mật & Quy tắc sử dụng hợp lệ', '3. Accounts, Security & Acceptable Use'),
      summary: t(
        'Sử dụng hệ thống đúng mục đích và cùng chung tay giữ an toàn cho dữ liệu của mọi tài khoản.',
        'Use the platform responsibly while our security controls safeguard account and project integrity.'
      ),
      points: [
        {
          label: t('Bảo vệ thông tin đăng nhập', 'Account protection'),
          detail: t(
            'Mỗi tài khoản tự bảo mật mật khẩu; hệ thống áp dụng khóa tạm khi nhập sai liên tiếp nhiều lần, giới hạn tần suất truy cập và tách biệt dữ liệu theo chủ sở hữu.',
            'Keep credentials secure; GreyTest enforces temporary lockouts after repeated failed logins, request rate limiting, and strict owner isolation.'
          ),
        },
        {
          label: t('Hành vi bị nghiêm cấm', 'Prohibited actions'),
          detail: t(
            'Nghiêm cấm tấn công quá tải, dò tìm lỗ hổng, truy cập trái phép dự án của người khác hoặc lạm dụng API AI.',
            'Denial-of-service attacks, vulnerability probing, unauthorized access to other users’ projects, and API abuse are strictly prohibited.'
          ),
        },
      ],
    },
    {
      id: 'quotas-vnpay',
      icon: CreditCard,
      shortLabel: t('Hạn mức & VNPay', 'Quotas & VNPay'),
      title: t('4. Hạn mức AI & Gói dịch vụ thanh toán qua VNPay', '4. AI Quotas & VNPay Service Plans'),
      summary: t(
        'Hạn mức sử dụng AI được phân bổ minh bạch theo từng gói và hỗ trợ nâng cấp trực tuyến kèm hóa đơn.',
        'AI usage quotas are allocated clearly per plan with online VNPay upgrades and accessible invoice records.'
      ),
      points: [
        {
          label: t('Chu kỳ gói dịch vụ', 'Plan quota cycles'),
          detail: t(
            'Hệ thống áp dụng hạn mức lượt gọi AI theo chu kỳ của các gói FREE, PLUS và PRO.',
            'AI request quotas follow the billing cycle configured for FREE, PLUS, and PRO plans.'
          ),
        },
        {
          label: t('Thanh toán & hóa đơn VNPay', 'VNPay billing & support'),
          detail: t(
            'Giao dịch nâng cấp hoặc gia hạn được thực hiện qua cổng VNPay và lưu lịch sử hóa đơn trong mục Cài đặt; quản trị viên sẽ hỗ trợ kiểm tra khi có sự cố giao dịch.',
            'Upgrades and renewals run through VNPay with invoice history saved in Settings; administrators can assist when billing issues occur.'
          ),
        },
      ],
    },
    {
      id: 'support-feedback',
      icon: LifeBuoy,
      shortLabel: t('Hỗ trợ & Phản hồi', 'Support & Feedback'),
      title: t('5. Liên hệ hỗ trợ & Phản hồi', '5. Support & Feedback'),
      summary: t(
        'Kênh gửi góp ý, báo lỗi kỹ thuật trực tiếp và nguyên tắc minh bạch khi quản trị viên cần hỗ trợ từ xa.',
        'Direct feedback channels inside the app and transparent safeguards whenever admin troubleshooting is needed.'
      ),
      points: [
        {
          label: t('Gửi yêu cầu ngay trong ứng dụng', 'In-app support channel'),
          detail: t(
            'Mọi góp ý, báo lỗi kỹ thuật hoặc yêu cầu hỗ trợ khẩn cấp vui lòng gửi trực tiếp tại mục Cài đặt → Phản hồi & Báo lỗi.',
            'Submit feedback, bug reports, or support requests directly under Settings → Feedback inside the application.'
          ),
        },
        {
          label: t('Hỗ trợ có kiểm soát', 'Controlled support access'),
          detail: t(
            'Khi quản trị viên cần kiểm tra dữ liệu dự án để hỗ trợ, yêu cầu phải đi qua quy trình phê duyệt nghiêm ngặt có giới hạn thời gian và lưu lịch sử kiểm tra.',
            'Any administrative inspection of project artifacts follows a strict, time-limited, and audited approval process.'
          ),
        },
      ],
    },
  ];

  return (
    <LegalDocumentLayout
      badgeIcon={FileText}
      badgeLabel={t('Quy định sử dụng', 'System Terms')}
      title={t('Điều khoản sử dụng GreyTest', 'GreyTest Terms of Use')}
      highlights={highlights}
      sections={sections}
      relatedLinks={[
        {
          to: '/privacy',
          label: t('Xem Chính sách bảo mật', 'View Privacy Policy'),
        },
        {
          to: '/help',
          label: t('Xem Hướng dẫn sử dụng', 'View User Guide'),
        },
      ]}
    />
  );
}
