// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../../shared/i18n/language';
import { ThemeProvider } from '../../../shared/theme/theme';
import * as adminApi from '../api/admin-api';
import { AdminInvoicesPage } from './AdminInvoicesPage';

vi.mock('../../auth/hooks/useAuth', () => ({
  useCurrentUser: () => ({ data: { id: 1, email: 'admin@greytest.dev', fullName: 'Admin', role: 'ADMIN' } }),
  useLogout: () => vi.fn(),
}));

vi.mock('../../payment/api/payment-api', () => ({
  fetchPublicTierPackages: vi.fn().mockResolvedValue([]),
}));

vi.mock('../api/admin-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/admin-api')>();
  return {
    ...actual,
    fetchServiceHealth: vi.fn().mockResolvedValue({ application: 'UP', database: 'UP', llmGateway: 'READY' }),
    fetchAdminInvoices: vi.fn(),
    fetchAdminInvoiceStats: vi.fn(),
  };
});

describe('AdminInvoicesPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(adminApi.fetchAdminInvoiceStats).mockResolvedValue({
      totalTransactions: 3,
      successCount: 2,
      failedCount: 1,
      pendingCount: 0,
      totalRevenue: 120000,
    });
    vi.mocked(adminApi.fetchAdminInvoices).mockResolvedValue([
      {
        id: 1,
        userId: 42,
        userEmail: 'khaitien@example.com',
        userFullName: 'Nguyen Van Khai Tien',
        userPhoneNumber: '0917936731',
        orderId: 'GT_1001',
        tier: 'PRO',
        amount: 80000,
        status: 'SUCCESS',
        vnpBankCode: 'NCB',
        vnpTransactionNo: '14285700',
        createdAt: '2026-12-03T10:30:00',
      },
      {
        id: 3,
        userId: 44,
        userEmail: 'plus@example.com',
        userFullName: 'User Plus',
        userPhoneNumber: null,
        orderId: 'GT_1003',
        tier: 'PLUS',
        amount: 40000,
        status: 'SUCCESS',
        vnpBankCode: 'VCB',
        vnpTransactionNo: '14285701',
        createdAt: '2026-12-03T11:00:00',
      },
      {
        id: 2,
        userId: 43,
        userEmail: 'failed@example.com',
        userFullName: 'User Failed',
        userPhoneNumber: null,
        orderId: 'GT_1002',
        tier: 'PLUS',
        amount: 40000,
        status: 'FAILED',
        createdAt: '2026-12-03T09:15:00',
      },
      {
        id: 4,
        userId: 45,
        userEmail: 'pending@example.com',
        userFullName: 'User Pending',
        userPhoneNumber: null,
        orderId: 'GT_PENDING',
        tier: 'PLUS',
        amount: 40000,
        status: 'PENDING',
        createdAt: '2026-12-03T08:00:00',
      },
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders revenue stats, invoice list, and opens electronic invoice modal for paid transactions', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <MemoryRouter initialEntries={['/admin/invoices']}>
              <AdminInvoicesPage />
            </MemoryRouter>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Quản lý hóa đơn & thanh toán' })).toBeVisible();
    expect(await screen.findByText('INV-GT_1001')).toBeVisible();
    expect(screen.getByText('INV-GT_1002')).toBeVisible();
    expect(screen.queryByText('INV-GT_PENDING')).not.toBeInTheDocument();
    expect(screen.queryByText('Đang chờ xác nhận')).not.toBeInTheDocument();
    expect(screen.getAllByText('80.000 đ').length).toBeGreaterThan(0);
    expect(screen.getByText('Nguyen Van Khai Tien')).toHaveAttribute('href', '/admin/users/42');

    // Kiểm tra biểu đồ cột chồng 2 màu (PLUS + PRO) theo Ngày / Tháng / Năm
    expect(screen.getByRole('heading', { level: 2, name: 'Xu hướng doanh thu, 30 ngày' })).toBeVisible();
    const chart = screen.getByLabelText('Biểu đồ xu hướng doanh thu');
    expect(chart).toBeInTheDocument();
    expect(chart.querySelector('[data-tier-segment="PLUS"]')).toBeInTheDocument();
    expect(chart.querySelector('[data-tier-segment="PRO"]')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Theo tháng' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Xu hướng doanh thu, 12 tháng' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Theo năm' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Xu hướng doanh thu, 5 năm' })).toBeVisible();

    // Chỉ giao dịch SUCCESS có nút Xem & In hóa đơn (2 giao dịch SUCCESS)
    const viewButtons = screen.getAllByRole('button', { name: 'Xem & In' });
    expect(viewButtons).toHaveLength(2);

    fireEvent.click(viewButtons[0]);
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByText('HÓA ĐƠN DỊCH VỤ ĐIỆN TỬ')).toBeVisible();
  });

  it('paginates the invoices table when there are more than 10 records', async () => {
    vi.mocked(adminApi.fetchAdminInvoices).mockResolvedValue(
      Array.from({ length: 12 }, (_, idx) => ({
        id: idx + 1,
        userId: 100 + idx,
        userEmail: `user${idx + 1}@example.com`,
        userFullName: `Customer ${idx + 1}`,
        userPhoneNumber: null,
        orderId: `GT_PAGE_${String(idx + 1).padStart(2, '0')}`,
        tier: idx % 2 === 0 ? ('PLUS' as const) : ('PRO' as const),
        amount: 40000,
        status: 'SUCCESS' as const,
        createdAt: '2026-12-03T10:00:00',
      })),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <MemoryRouter initialEntries={['/admin/invoices']}>
              <AdminInvoicesPage />
            </MemoryRouter>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('INV-GT_PAGE_01')).toBeVisible();
    expect(screen.getByText('INV-GT_PAGE_10')).toBeVisible();
    expect(screen.queryByText('INV-GT_PAGE_11')).not.toBeInTheDocument();
    expect(screen.getByText(/Hiển thị 1–10 \/ 12 giao dịch \(Trang 1 \/ 2\)/)).toBeVisible();

    const prevBtn = screen.getByRole('button', { name: 'Trang trước' });
    const nextBtn = screen.getByRole('button', { name: 'Trang sau' });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();

    fireEvent.click(nextBtn);
    expect(screen.getByText('INV-GT_PAGE_11')).toBeVisible();
    expect(screen.getByText('INV-GT_PAGE_12')).toBeVisible();
    expect(screen.queryByText('INV-GT_PAGE_01')).not.toBeInTheDocument();
    expect(screen.getByText(/Hiển thị 11–12 \/ 12 giao dịch \(Trang 2 \/ 2\)/)).toBeVisible();
    expect(nextBtn).toBeDisabled();

    fireEvent.click(prevBtn);
    expect(screen.getByText('INV-GT_PAGE_01')).toBeVisible();
  });
});
