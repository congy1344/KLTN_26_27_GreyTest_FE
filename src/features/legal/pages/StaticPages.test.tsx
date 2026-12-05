// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../../shared/i18n/language';
import { ThemeProvider } from '../../../shared/theme/theme';
import { ForbiddenPage, NotFoundPage } from '../../../shared/pages/ErrorStatusPage';
import { HelpPage } from './HelpPage';
import { PrivacyPage } from './PrivacyPage';
import { TermsPage } from './TermsPage';

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <LanguageProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', window.location.pathname || '/');
});

describe('Public guide, legal & error pages', () => {
  it('renders dedicated HelpPage with 7-step workflow, TOC, and navigation links', () => {
    localStorage.setItem('greytest.token', 'token');
    renderWithProviders(<HelpPage />);
    expect(screen.getByRole('button', { name: 'Quay lại' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cài đặt chung' })).toHaveAttribute('href', '/settings');
    expect(screen.getByRole('heading', { name: 'Hướng dẫn & Trợ giúp GreyTest' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Mục lục trang' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Độ phủ & Refinement/i })).toHaveAttribute('href', '#step-coverage');
    expect(screen.getByRole('heading', { name: /7 bước trong GreyTest/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Docker Sandbox ngắt mạng/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Đo phủ JaCoCo/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gửi phản hồi / Báo lỗi' })).toHaveAttribute('href', '/settings?tab=feedback');
    expect(screen.getByRole('link', { name: 'Xem Điều khoản sử dụng' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Xem Chính sách bảo mật' })).toHaveAttribute('href', '/privacy');
  });

  it('renders TermsPage with friendly layout, TOC, highlights, and VNPay/support rules', () => {
    renderWithProviders(<TermsPage />);
    expect(screen.getByRole('button', { name: 'Quay lại' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Cài đặt chung' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Điều khoản sử dụng GreyTest' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Mục lục trang' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Phạm vi kỹ thuật/i })).toHaveAttribute('href', '#technical-scope');
    expect(screen.getByRole('heading', { name: 'Hỗ trợ Java Spring Boot' })).toBeInTheDocument();
    expect(screen.queryByText(/Khóa luận tốt nghiệp/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Phạm vi đề tài/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '1. Phạm vi kỹ thuật hỗ trợ' })).toBeInTheDocument();
    expect(screen.getAllByText(/Java 8–21/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/quy trình phê duyệt nghiêm ngặt/i)).toBeInTheDocument();
    expect(screen.getByText(/cổng VNPay/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem Chính sách bảo mật' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Xem Hướng dẫn sử dụng' })).toHaveAttribute('href', '/help');
  });

  it('renders PrivacyPage with general user-friendly copy without exposing internal security details', () => {
    renderWithProviders(<PrivacyPage />);
    expect(screen.getByRole('button', { name: 'Quay lại' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chính sách bảo mật GreyTest' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Mục lục trang' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Bảo vệ dữ liệu lưu trữ/i })).toHaveAttribute('href', '#storage-encryption');
    expect(screen.getByRole('heading', { name: 'Mã nguồn riêng tư' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '3. Quyền riêng tư dữ liệu dự án' })).toBeInTheDocument();
    expect(screen.queryByText(/AES-256-GCM/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/POSIX 0700/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Layer 7 WAF/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/user_activity_log/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Xem chi tiết kỹ thuật/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Thanh toán & nhật ký bảo mật/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/khóa API/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem Điều khoản sử dụng' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Xem Hướng dẫn sử dụng' })).toHaveAttribute('href', '/help');
  });

  it('renders NotFoundPage and ForbiddenPage with clear status and recovery actions', () => {
    renderWithProviders(<NotFoundPage />);
    expect(screen.getByText('HTTP 404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/');

    cleanup();
    localStorage.setItem('greytest.token', 'token');
    renderWithProviders(<NotFoundPage />);
    expect(screen.getByRole('link', { name: 'Về trang dự án' })).toHaveAttribute('href', '/projects');

    cleanup();
    renderWithProviders(<ForbiddenPage />);
    expect(screen.getByText('HTTP 403')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Không có quyền truy cập' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Đăng nhập cổng Quản trị' })).not.toBeInTheDocument();
    expect(screen.queryByText(/phân tách cổng/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Về trang dự án' })).toHaveAttribute('href', '/projects');
  });

  it('automatically highlights TOC item on scroll and on click', async () => {
    renderWithProviders(<PrivacyPage />);

    const firstLink = screen.getByRole('link', { name: /Dữ liệu thu thập/i });
    const thirdLink = screen.getByRole('link', { name: /Quyền riêng tư dự án/i });
    const lastLink = screen.getByRole('link', { name: /Quyền của bạn/i });

    expect(firstLink).toHaveAttribute('aria-current', 'location');

    const tops: Record<string, number> = {
      'data-collected': -300,
      'account-auth': -100,
      'project-privacy': 80,
      'storage-encryption': 420,
      'isolated-sandbox': 720,
      'ai-and-network': 1020,
      'your-rights': 1320,
    };

    for (const [id, top] of Object.entries(tops)) {
      const el = document.getElementById(id);
      if (el) {
        vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
          top,
          bottom: top + 200,
          left: 0,
          right: 800,
          width: 800,
          height: 200,
          x: 0,
          y: top,
          toJSON: () => ({}),
        } as DOMRect);
      }
    }

    fireEvent.scroll(window);

    await waitFor(() => {
      expect(thirdLink).toHaveAttribute('aria-current', 'location');
    });
    expect(firstLink).not.toHaveAttribute('aria-current', 'location');

    fireEvent.click(lastLink);
    expect(lastLink).toHaveAttribute('aria-current', 'location');
    expect(thirdLink).not.toHaveAttribute('aria-current', 'location');

    vi.restoreAllMocks();
  });
});
