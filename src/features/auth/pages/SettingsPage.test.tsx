// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SettingsPage } from './SettingsPage';
import * as authHooks from '../hooks/useAuth';
import * as paymentApi from '../../payment/api/payment-api';
import * as feedbackApi from '../../feedback/api/user-feedback-api';
import { ThemeProvider } from '../../../shared/theme/theme';
import { LanguageProvider } from '../../../shared/i18n/language';

const cancelPlanMock = vi.hoisted(() => ({
  isPending: false,
  isError: false,
  isSuccess: false,
  error: null as any,
  reset: vi.fn(),
  mutate: vi.fn(),
}));

vi.mock('../hooks/useAuth', () => ({
  useCurrentUser: vi.fn(() => ({ data: undefined, isLoading: false })),
  useUserQuota: vi.fn(() => ({ data: undefined, isLoading: false })),
  useLogout: vi.fn(() => vi.fn()),
  useCancelSubscription: vi.fn(() => cancelPlanMock),
}));

vi.mock('../../payment/api/payment-api', () => ({
  fetchPublicTierPackages: vi.fn(() => Promise.resolve([])),
  fetchPaymentHistory: vi.fn(() => Promise.resolve([])),
}));

vi.mock('../../feedback/api/user-feedback-api', () => ({
  fetchMyFeedbacks: vi.fn(() => Promise.resolve([])),
  submitFeedback: vi.fn(() => Promise.resolve({ id: 1 })),
}));

function renderSettingsPage(queryClient: QueryClient, initialEntry = '/settings?tab=general') {
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <SettingsPage />
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('SettingsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([]);
    vi.mocked(paymentApi.fetchPaymentHistory).mockResolvedValue([]);
    vi.mocked(authHooks.useUserQuota).mockReturnValue({ data: undefined, isLoading: false } as any);
    cancelPlanMock.isPending = false;
    cancelPlanMock.isError = false;
    cancelPlanMock.isSuccess = false;
    cancelPlanMock.error = null;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders general settings with theme/language toggles, support links, /profile link, and no duplicate account summary or upgrade button', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien@example.com',
        fullName: 'Nguyen Van Khai Tien',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 100,
        used: 30,
        remaining: 70,
        periodStart: '2026-11-01',
        resetDate: '2026-11-08',
      },
      isLoading: false,
    } as any);

    renderSettingsPage(queryClient, '/settings?tab=general');

    expect(screen.getByText('Cài đặt & Gói dịch vụ')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hồ sơ cá nhân/i })).toHaveAttribute('href', '/profile');

    // Theme & language controls
    expect(screen.getByTestId('theme-light-btn')).toBeInTheDocument();
    expect(screen.getByTestId('theme-dark-btn')).toBeInTheDocument();
    expect(screen.getByTestId('lang-vi-btn')).toBeInTheDocument();
    expect(screen.getByTestId('lang-en-btn')).toBeInTheDocument();

    // Support & Legal links
    expect(screen.getByRole('link', { name: /Hướng dẫn & Trợ giúp/i })).toHaveAttribute('href', '/help');
    expect(screen.getByRole('link', { name: /Điều khoản sử dụng/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /Chính sách bảo mật/i })).toHaveAttribute('href', '/privacy');

    // Không lặp thẻ tóm tắt tài khoản hay nút Nâng cấp gói trên tab=general
    const main = screen.getByRole('main');
    expect(within(main).queryByText('khaitien@example.com')).not.toBeInTheDocument();
    expect(within(main).queryByText('Nguyen Van Khai Tien')).not.toBeInTheDocument();
    expect(within(main).queryByText('Tài khoản FREE')).not.toBeInTheDocument();
    expect(within(main).queryByRole('button', { name: /Quản lý gói dịch vụ/i })).not.toBeInTheDocument();
    expect(within(main).queryByRole('button', { name: /Nâng cấp gói/i })).not.toBeInTheDocument();
    expect(within(main).queryByRole('heading', { name: /Hạn mức sử dụng/i })).not.toBeInTheDocument();
  });

  it('exposes ARIA tablist/tab/tabpanel attributes and switches between tabs cleanly', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien@example.com',
        fullName: 'Nguyen Van Khai Tien',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    renderSettingsPage(queryClient, '/settings');

    const tablist = screen.getByRole('tablist');
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(3);

    const generalTab = screen.getByTestId('tab-general');
    const subTab = screen.getByTestId('tab-subscription');
    const feedbackTab = screen.getByTestId('tab-feedback');

    expect(generalTab).toHaveAttribute('aria-selected', 'true');
    expect(subTab).toHaveAttribute('aria-selected', 'false');
    expect(feedbackTab).toHaveAttribute('aria-selected', 'false');

    const generalPanel = screen.getByRole('tabpanel');
    expect(generalPanel).toHaveAttribute('aria-labelledby', generalTab.getAttribute('id'));
    expect(generalTab).toHaveAttribute('aria-controls', generalPanel.getAttribute('id'));

    // Chuyển sang tab subscription
    fireEvent.click(subTab);
    expect(subTab).toHaveAttribute('aria-selected', 'true');
    expect(generalTab).toHaveAttribute('aria-selected', 'false');
    const subPanel = screen.getByRole('tabpanel');
    expect(subPanel).toHaveAttribute('aria-labelledby', subTab.getAttribute('id'));
    expect(screen.getByText('Các gói dịch vụ GreyTest')).toBeInTheDocument();

    // Chuyển sang tab feedback
    fireEvent.click(feedbackTab);
    expect(feedbackTab).toHaveAttribute('aria-selected', 'true');
    const feedbackPanel = screen.getByRole('tabpanel');
    expect(feedbackPanel).toHaveAttribute('aria-labelledby', feedbackTab.getAttribute('id'));
    expect(screen.getByText('Gửi phản hồi cho Quản trị viên')).toBeInTheDocument();
  });

  it('renders quota bar with brand color below 70%, synchronized tier-card styling, custom features, and opens UpgradeToProModal for FREE user', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'sync@example.com',
        fullName: 'Sync Tester',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 100,
        used: 25,
        remaining: 75,
        periodStart: '2026-10-01',
        resetDate: '2026-11-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: ['Tính năng Free tùy chỉnh'], description: '', active: true },
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 40000, cycle: 'MONTHLY', quotaLimit: 600, batchConcurrency: 4, features: ['Tính năng Plus tùy chỉnh'], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 80000, cycle: 'MONTHLY', quotaLimit: 1500, batchConcurrency: 8, features: ['Tính năng Pro tùy chỉnh'], description: '', active: true },
    ]);

    const { container } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    // Quota card + Tier Tag + thanh tiến độ dùng bg-brand khi < 70%
    expect(screen.getByRole('heading', { name: 'Hạn mức sử dụng' })).toBeInTheDocument();
    expect(screen.getByText('Tài khoản FREE')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument();
    expect(screen.getByText('1/10/2026')).toBeInTheDocument();
    expect(screen.getByText('1/11/2026')).toBeInTheDocument();
    const progressFill = container.querySelector('[style*="width: 25%"]');
    expect(progressFill).toHaveClass('bg-brand');

    // Tier cards & custom features
    await waitFor(() => {
      expect(screen.getByText('Tính năng Free tùy chỉnh')).toBeInTheDocument();
    });
    expect(screen.getByText('Tính năng Plus tùy chỉnh')).toBeInTheDocument();
    expect(screen.getByText('Tính năng Pro tùy chỉnh')).toBeInTheDocument();

    const freeCard = container.querySelector('[data-tier="FREE"]');
    const plusCard = container.querySelector('[data-tier="PLUS"]');
    const proCard = container.querySelector('[data-tier="PRO"]');

    expect(freeCard).toHaveClass('tier-card');
    expect(freeCard).toHaveAttribute('data-current', 'true');
    expect(plusCard).toHaveClass('tier-card');
    expect(plusCard).toHaveAttribute('data-current', 'false');
    expect(proCard).toHaveClass('tier-card');
    expect(proCard).toHaveAttribute('data-current', 'false');

    const upgradePlusBtn = screen.getByRole('button', { name: 'Nâng cấp PLUS' });
    const upgradeProBtn = screen.getByRole('button', { name: /Nâng cấp PRO/i });
    expect(upgradePlusBtn).toHaveClass('btn-tier');
    expect(upgradeProBtn).toHaveClass('btn-tier');

    // Click nâng cấp -> mở UpgradeToProModal
    expect(screen.queryByText('Chọn gói mở rộng hạn mức AI')).not.toBeInTheDocument();
    fireEvent.click(upgradeProBtn);
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(screen.getByText('Chọn gói mở rộng hạn mức AI')).toBeInTheDocument();
  });

  it('hides deactivated tier packages when admin pauses non-current tiers', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'chuti@example.com',
        fullName: 'Nguyen ChuTi_Store Tien',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 100,
        used: 20,
        remaining: 80,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    const { container } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    await waitFor(() => {
      expect(container.querySelector('[data-tier="PLUS"]')).not.toBeInTheDocument();
    });
    expect(container.querySelector('[data-tier="FREE"]')).toBeInTheDocument();
    expect(container.querySelector('[data-tier="PRO"]')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Nâng cấp PLUS/i })).not.toBeInTheDocument();
  });

  it('keeps current FREE package visible with paused notice when FREE is paused by admin', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'admin@gmail.com',
        fullName: 'GreyTest Administrator',
        role: 'ADMIN',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 50,
        used: 0,
        remaining: 50,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 10000, cycle: 'WEEKLY', quotaLimit: 200, batchConcurrency: 3, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    const { container } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    await waitFor(() => {
      expect(screen.getByText(/Đang tạm dừng áp dụng cho người dùng mới/i)).toBeInTheDocument();
    });

    const freeCard = container.querySelector('[data-tier="FREE"]') as HTMLElement;
    expect(freeCard).toBeInTheDocument();
    expect(within(freeCard).getByRole('button', { name: 'Gói hiện tại' })).toBeDisabled();
    expect(container.querySelector('[data-tier="PLUS"]')).toBeInTheDocument();
    expect(container.querySelector('[data-tier="PRO"]')).toBeInTheDocument();
  });

  it('keeps current PLUS package visible, supports renewal when active, and disables renewal when PLUS is paused', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 2,
        email: 'plus_user@example.com',
        fullName: 'Plus Member',
        role: 'USER',
        tier: 'PLUS',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'PLUS',
        limit: 200,
        used: 50,
        remaining: 150,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    // Trường hợp 1: PLUS đang hoạt động -> hiển thị nút Gia hạn thêm gói PLUS và mở modal khi click
    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: [], description: '', active: true },
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 10000, cycle: 'WEEKLY', quotaLimit: 200, batchConcurrency: 3, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    const { unmount } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    const renewBtn = await screen.findByRole('button', { name: /Gia hạn thêm gói PLUS/i });
    fireEvent.click(renewBtn);
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    unmount();
    queryClient.clear();

    // Trường hợp 2: PLUS bị admin tạm dừng -> vẫn hiện thẻ PLUS nhưng tắt gia hạn
    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    const { container } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    await waitFor(() => {
      expect(screen.getByText(/Gói này đang tạm dừng đăng ký mới\/gia hạn/i)).toBeInTheDocument();
    });

    const plusCard = container.querySelector('[data-tier="PLUS"]') as HTMLElement;
    expect(plusCard).toBeInTheDocument();
    expect(within(plusCard).getByText(/Đang sử dụng|Đang kích hoạt|đang hoạt động/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Gia hạn thêm gói PLUS/i })).not.toBeInTheDocument();
  });

  it('keeps current PRO package visible, shows renewal when active, and disables renewal when PRO is paused', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 3,
        email: 'pro-user@example.com',
        fullName: 'Pro User',
        role: 'USER',
        tier: 'PRO',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'PRO',
        limit: 300,
        used: 12,
        remaining: 288,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    // Trường hợp 1: PRO hoạt động -> có nút Gia hạn thêm gói PRO và thông tin chu kỳ trả phí
    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: [], description: '', active: true },
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 10000, cycle: 'WEEKLY', quotaLimit: 200, batchConcurrency: 3, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    const { unmount } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    expect(screen.getByText('Tài khoản PRO')).toBeInTheDocument();
    expect(screen.getByText(/Theo chu kỳ đăng ký \(cần gia hạn khi hết hạn\)/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Nâng cấp gói$/i })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Gia hạn thêm gói PRO/i })).toBeInTheDocument();

    unmount();
    queryClient.clear();

    // Trường hợp 2: PRO bị tạm dừng -> vẫn hiện thẻ PRO nhưng tắt nút gia hạn
    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: [], description: '', active: true },
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 10000, cycle: 'WEEKLY', quotaLimit: 200, batchConcurrency: 3, features: [], description: '', active: true },
    ]);

    const { container } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    await waitFor(() => {
      expect(screen.getByText(/Gói này đang tạm dừng đăng ký mới\/gia hạn/i)).toBeInTheDocument();
    });

    const proCard = container.querySelector('[data-tier="PRO"]') as HTMLElement;
    expect(proCard).toBeInTheDocument();
    expect(within(proCard).getByText(/Đang sử dụng|Đang kích hoạt|đang hoạt động/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Gia hạn thêm gói PRO/i })).not.toBeInTheDocument();
  });

  it('allows paid user to cancel plan from payment history or Free card downgrade button, and scopes cancel alerts to subscription tab', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien@example.com',
        fullName: 'Nguyen Van Khai Tien',
        role: 'USER',
        tier: 'PRO',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'PRO',
        limit: 300,
        used: 50,
        remaining: 250,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    cancelPlanMock.isSuccess = true;

    renderSettingsPage(queryClient, '/settings?tab=subscription');

    expect(screen.getByText('Đã hủy gói. Tài khoản đã chuyển về Free.')).toHaveAttribute('role', 'status');
    expect(screen.getByText('Các gói dịch vụ GreyTest')).toBeInTheDocument();
    expect(screen.getByText('Lịch sử thanh toán & Hóa đơn')).toBeInTheDocument();

    const cancelBtn = screen.getByRole('button', { name: 'Hủy gói' });
    fireEvent.click(cancelBtn);

    expect(screen.getByText('Xác nhận hủy gói dịch vụ?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hủy' }));
    expect(cancelPlanMock.mutate).toHaveBeenCalled();

    // Đổi sang tab=general -> alert hủy gói không bị lạc sang tab khác
    fireEvent.click(screen.getByTestId('tab-general'));
    expect(screen.queryByText(/Đã hủy gói/i)).not.toBeInTheDocument();
  });

  it('renders feedback tab and allows submitting user feedback to admin', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien@example.com',
        fullName: 'Nguyen Van Khai Tien',
        role: 'USER',
        tier: 'PRO',
      },
      isLoading: false,
    } as any);

    renderSettingsPage(queryClient, '/settings?tab=feedback');

    expect(screen.getByText('Gửi phản hồi cho Quản trị viên')).toBeInTheDocument();
    expect(screen.getByText('Lịch sử phản hồi đã gửi')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('feedback-title-input'), {
      target: { value: 'Lỗi sinh Test Case cho Service' },
    });
    fireEvent.change(screen.getByTestId('feedback-content-input'), {
      target: { value: 'Khi chọn batch 2 thì hệ thống bị timeout' },
    });

    const submitBtn = screen.getByTestId('submit-feedback-btn');
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(feedbackApi.submitFeedback).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Lỗi sinh Test Case cho Service',
          content: 'Khi chọn batch 2 thì hệ thống bị timeout',
        })
      );
    });
  });

  it('falls back cleanly to tab-general when tab query param is invalid', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien@example.com',
        fullName: 'Nguyen Van Khai Tien',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    renderSettingsPage(queryClient, '/settings?tab=invalid');

    expect(screen.getByTestId('tab-general')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('tab-subscription')).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('tab-feedback')).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('theme-light-btn')).toBeInTheDocument();
  });

  it('renders translated English labels cleanly across all settings tabs', () => {
    localStorage.setItem('greytest.language', 'en');

    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien@example.com',
        fullName: 'Nguyen Van Khai Tien',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 100,
        used: 20,
        remaining: 80,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    renderSettingsPage(queryClient, '/settings?tab=general');

    expect(screen.getByRole('heading', { level: 1, name: 'Settings & Subscriptions' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /User Profile/i })).toHaveAttribute('href', '/profile');
    expect(screen.getByTestId('tab-general')).toHaveTextContent('General');
    expect(screen.getByTestId('tab-subscription')).toHaveTextContent('Subscription & Invoices');
    expect(screen.getByTestId('tab-feedback')).toHaveTextContent('Feedback & Support');
    expect(screen.getByRole('heading', { name: 'Appearance & Language' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Support & Legal' })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tab-subscription'));
    expect(screen.getByRole('heading', { name: 'Usage quota' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'GreyTest Subscription Plans' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Payment History & Invoices/i })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tab-feedback'));
    expect(screen.getByRole('heading', { name: 'Submit Feedback to Admin' })).toBeInTheDocument();
  });

  it('renders 100% and bg-danger progress bar when quota limit is 0 and exceeded is true', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'zero-limit@example.com',
        fullName: 'Zero Limit User',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 0,
        used: 5,
        remaining: 0,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: true,
      },
      isLoading: false,
    } as any);

    const { container } = renderSettingsPage(queryClient, '/settings?tab=subscription');

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText(/Đã hết hạn mức chu kỳ này/i)).toBeInTheDocument();
    const fill = container.querySelector('[style*="width: 100%"]');
    expect(fill).toBeInTheDocument();
    expect(fill).toHaveClass('bg-danger');
  });

  it('renders paused-tier-notice with whitespace-normal and without whitespace-nowrap', async () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'paused-free@example.com',
        fullName: 'Paused Free User',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 50,
        used: 0,
        remaining: 50,
        periodStart: '2026-11-01',
        resetDate: '2026-12-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    vi.mocked(paymentApi.fetchPublicTierPackages).mockResolvedValue([
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 10000, cycle: 'WEEKLY', quotaLimit: 200, batchConcurrency: 3, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    renderSettingsPage(queryClient, '/settings?tab=subscription');

    const notice = await screen.findByTestId('paused-tier-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveClass('whitespace-normal');
    expect(notice).not.toHaveClass('whitespace-nowrap');
  });
});
