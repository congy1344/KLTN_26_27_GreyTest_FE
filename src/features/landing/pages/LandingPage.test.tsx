// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../../shared/i18n/language';
import { ThemeProvider } from '../../../shared/theme/theme';
import { fetchPublicTierPackages } from '../../payment/api/payment-api';
import { LandingPage } from './LandingPage';

vi.mock('../../payment/api/payment-api', () => ({
  fetchPublicTierPackages: vi.fn(),
}));

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderPage(initialEntry = '/') {
  const queryClient = createQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <ThemeProvider>
          <LanguageProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
            </Routes>
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.mocked(fetchPublicTierPackages).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  localStorage.removeItem('greytest.token');
  vi.clearAllMocks();
});

describe('LandingPage', () => {
  it('sends visitors to sign up or sign in', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Test sinh ra từ chính mã nguồn' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Tải dự án đầu tiên' })).toHaveAttribute('href', '/register');
    expect(screen.getAllByRole('link', { name: 'Đăng nhập' })[0]).toHaveAttribute('href', '/login');
    expect(screen.getByRole('region', { name: 'Ví dụ mã nguồn service' })).toHaveTextContent('assertNoResourceConflict');
  });

  it('displays the 3 pricing tiers (FREE, PLUS, PRO) for unauthenticated visitors', async () => {
    vi.mocked(fetchPublicTierPackages).mockResolvedValue([
      {
        code: 'FREE',
        name: 'Gói miễn phí',
        price: 0,
        cycle: 'MONTHLY',
        quotaLimit: 50,
        batchConcurrency: 2,
        features: ['50 lượt gọi AI mỗi tuần'],
        description: 'Mô tả gói FREE từ API',
        active: true,
        resetCycle: 'WEEKLY',
      },
      {
        code: 'PLUS',
        name: 'Gói tiêu chuẩn',
        price: 49000,
        cycle: 'MONTHLY',
        quotaLimit: 600,
        batchConcurrency: 4,
        features: ['600 lượt gọi AI mỗi tháng'],
        description: 'Mô tả gói PLUS từ API',
        active: true,
        resetCycle: 'MONTHLY',
      },
      {
        code: 'PRO',
        name: 'Gói chuyên nghiệp',
        price: 99000,
        cycle: 'MONTHLY',
        quotaLimit: 1500,
        batchConcurrency: 8,
        features: ['1.500 lượt gọi AI mỗi tháng', 'JaCoCo Refinement'],
        description: 'Mô tả gói PRO từ API',
        active: true,
        resetCycle: 'MONTHLY',
      },
    ]);

    renderPage();

    expect(screen.getByRole('link', { name: 'Bảng giá' })).toHaveAttribute('href', '#pricing');
    expect(screen.getByRole('heading', { level: 2, name: 'Các gói dịch vụ GreyTest' })).toBeVisible();
    expect(await screen.findByText('49.000đ')).toBeVisible();
    expect(screen.getByText('99.000đ')).toBeVisible();
    expect(screen.getByText('Mô tả gói FREE từ API')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Bắt đầu miễn phí' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Đăng ký gói PLUS' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Đăng ký gói PRO' })).toHaveAttribute('href', '/register');
  });

  it('highlights the active header link as the visitor scrolls between sections', () => {
    renderPage();

    const howLink = screen.getByRole('link', { name: 'Cách hoạt động' });
    const greyBoxLink = screen.getByRole('link', { name: 'Grey-box' });
    const pricingLink = screen.getByRole('link', { name: 'Bảng giá' });

    const setSectionTops = (tops: Record<string, number>) => {
      for (const [id, top] of Object.entries(tops)) {
        const el = document.getElementById(id);
        if (!el) continue;
        vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
          top,
          bottom: top + 500,
          left: 0,
          right: 1000,
          width: 1000,
          height: 500,
          x: 0,
          y: top,
          toJSON: () => ({}),
        });
      }
    };

    // Đang ở section Grey-box
    setSectionTops({ 'how-it-works': -400, 'grey-box': 80, traceability: 600, pricing: 1200 });
    fireEvent.scroll(window);
    expect(greyBoxLink).toHaveAttribute('aria-current', 'location');
    expect(howLink).not.toHaveAttribute('aria-current');
    expect(pricingLink).not.toHaveAttribute('aria-current');

    // Cuộn lên đầu trang (vùng hero) -> bỏ highlight
    setSectionTops({ 'how-it-works': 500, 'grey-box': 1100, traceability: 1700, pricing: 2300 });
    fireEvent.scroll(window);
    expect(greyBoxLink).not.toHaveAttribute('aria-current');

    // Bấm trực tiếp vào mục Bảng giá trên header
    fireEvent.click(pricingLink);
    expect(pricingLink).toHaveAttribute('aria-current', 'location');
  });

  it('renders the sliding nav pill and prevents intermediate scroll-spy flicker until manual scroll', () => {
    renderPage();

    const pill = screen.getByTestId('landing-nav-pill');
    expect(pill).toBeInTheDocument();

    const pricingLink = screen.getByRole('link', { name: 'Bảng giá' });
    const howLink = screen.getByRole('link', { name: 'Cách hoạt động' });

    const pricingEl = document.getElementById('pricing');
    const howEl = document.getElementById('how-it-works');
    if (pricingEl) {
      Object.defineProperty(pricingEl, 'scrollIntoView', {
        configurable: true,
        writable: true,
        value: vi.fn(),
      });
    }

    if (howEl) {
      vi.spyOn(howEl, 'getBoundingClientRect').mockReturnValue({
        top: 60,
        bottom: 560,
        left: 0,
        right: 1000,
        width: 1000,
        height: 500,
        x: 0,
        y: 60,
        toJSON: () => ({}),
      });
    }
    if (pricingEl) {
      vi.spyOn(pricingEl, 'getBoundingClientRect').mockReturnValue({
        top: 1200,
        bottom: 1700,
        left: 0,
        right: 1000,
        width: 1000,
        height: 500,
        x: 0,
        y: 1200,
        toJSON: () => ({}),
      });
    }

    fireEvent.click(pricingLink);
    expect(pricingLink).toHaveAttribute('aria-current', 'location');
    expect(pricingEl?.scrollIntoView).toHaveBeenCalled();

    // Sự kiện scroll trung gian trong lúc smooth scroll không làm nhảy highlight về mục trước đó
    fireEvent.scroll(window);
    expect(pricingLink).toHaveAttribute('aria-current', 'location');
    expect(howLink).not.toHaveAttribute('aria-current');

    // Khi người dùng cuộn thủ công bằng wheel, khóa scroll-spy được mở lại ngay
    fireEvent.wheel(window);
    fireEvent.scroll(window);
    expect(howLink).toHaveAttribute('aria-current', 'location');
    expect(pricingLink).not.toHaveAttribute('aria-current');
  });

  it('renders the multi-column public footer with product, resource, and legal links', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Quy trình hoạt động' })).toHaveAttribute('href', '/#how-it-works');
    expect(screen.getByRole('link', { name: 'Gói dịch vụ & Bảng giá' })).toHaveAttribute('href', '/#pricing');
    expect(screen.getByRole('link', { name: 'Hướng dẫn sử dụng' })).toHaveAttribute('href', '/help');
    expect(screen.getByRole('link', { name: 'An toàn & Sandbox' })).toHaveAttribute('href', '/security');
    expect(screen.getByRole('link', { name: 'Về GreyTest' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: 'Liên hệ & Hỗ trợ' })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('link', { name: 'Điều khoản sử dụng' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Chính sách bảo mật' })).toHaveAttribute('href', '/privacy');
  });

  it('syncs active section from initial hash and re-scrolls when clicking a footer hash link after nav selection', () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    const scrollIntoViewMock = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoViewMock,
    });

    try {
      renderPage('/#pricing');

      const pricingNavLink = screen.getByRole('link', { name: 'Bảng giá' });
      const faqNavLink = screen.getByRole('link', { name: 'Hỏi đáp' });
      expect(pricingNavLink).toHaveAttribute('aria-current', 'location');
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);

      // Chọn mục khác trên thanh nav (dùng replaceState), sau đó bấm lại link /#pricing ở footer
      fireEvent.click(faqNavLink);
      expect(faqNavLink).toHaveAttribute('aria-current', 'location');

      fireEvent.click(screen.getByRole('link', { name: 'Gói dịch vụ & Bảng giá' }));
      expect(pricingNavLink).toHaveAttribute('aria-current', 'location');
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(3);
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalDescriptor);
      } else {
        delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      }
    }
  });

  it('renders the FAQ section and toggles accordion items', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Hỏi đáp' })).toHaveAttribute('href', '#faq');
    expect(screen.getByRole('heading', { level: 2, name: 'Câu hỏi thường gặp' })).toBeVisible();

    const firstQuestion = screen.getByRole('button', { name: 'GreyTest hỗ trợ loại dự án nào?' });
    const secondQuestion = screen.getByRole('button', { name: 'Grey-box khác gì với Black-box và White-box?' });

    // Mặc định đóng tất cả các mục FAQ khi vừa mở trang
    expect(firstQuestion).toHaveAttribute('aria-expanded', 'false');
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(firstQuestion);
    expect(firstQuestion).toHaveAttribute('aria-expanded', 'true');
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(secondQuestion);
    expect(firstQuestion).toHaveAttribute('aria-expanded', 'false');
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/GreyTest đọc cấu trúc mã nguồn/)).toBeVisible();

    fireEvent.click(secondQuestion);
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');
  });

  it('takes signed-in users straight to their projects', () => {
    localStorage.setItem('greytest.token', 'token');
    const queryClient = createQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <ThemeProvider>
            <LanguageProvider>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/projects" element={<p>Projects page</p>} />
              </Routes>
            </LanguageProvider>
          </ThemeProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByText('Projects page')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Test sinh ra từ chính mã nguồn' })).not.toBeInTheDocument();
    expect(fetchPublicTierPackages).not.toHaveBeenCalled();
  });
});
