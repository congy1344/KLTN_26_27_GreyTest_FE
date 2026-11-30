// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminBreakGlassPage } from './AdminBreakGlassPage';
import { LanguageProvider } from '../../../shared/i18n/language';
import { ThemeProvider } from '../../../shared/theme/theme';

const mockRequestMutate = vi.fn();
const mockApproveMutate = vi.fn();
const mockRevokeMutate = vi.fn();

const mockPending = [
  {
    id: 101,
    projectId: 1376,
    adminUserId: 2,
    approverUserId: 1,
    reason: 'Khách hàng nhờ kiểm tra lỗi AST trên dự án.',
    durationMinutes: 60,
    status: 'PENDING',
    grantedAt: null,
    expiresAt: null,
    active: false,
  },
];

const mockActive = [
  {
    id: 102,
    projectId: 999,
    adminUserId: 1,
    approverUserId: 2,
    reason: 'Hỗ trợ kiểm tra báo cáo JaCoCo Coverage.',
    durationMinutes: 30,
    status: 'APPROVED',
    grantedAt: '2026-11-28T10:00:00Z',
    expiresAt: '2026-11-28T10:30:00Z',
    active: true,
  },
];

vi.mock('../../auth/hooks/useAuth', () => ({
  useCurrentUser: () => ({
    data: { id: 1, email: 'admin1@greytest.dev', fullName: 'Admin One', role: 'ADMIN' },
  }),
  useLogout: () => vi.fn(),
}));

vi.mock('../hooks/useAdmin', () => ({
  usePendingBreakGlass: () => ({
    data: mockPending,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useActiveBreakGlass: () => ({
    data: mockActive,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useAdminUsers: () => ({
    data: {
      content: [
        { id: 1, email: 'admin1@greytest.dev', fullName: 'Admin One', role: 'ADMIN' },
        { id: 2, email: 'admin2@greytest.dev', fullName: 'Admin Two', role: 'ADMIN' },
      ],
    },
  }),
  useBreakGlassMutations: () => ({
    request: { mutate: mockRequestMutate, isPending: false },
    approve: { mutate: mockApproveMutate, isPending: false },
    revoke: { mutate: mockRevokeMutate, isPending: false },
  }),
  useServiceHealth: () => ({ data: { application: 'UP' }, isFetching: false }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AdminBreakGlassPage', () => {
  it('renders Break-Glass header, pending requests, active grants, and submits a new request', () => {
    render(
      <MemoryRouter initialEntries={['/admin/break-glass?projectId=1376']}>
        <ThemeProvider>
          <LanguageProvider>
            <AdminBreakGlassPage />
          </LanguageProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Quyền truy cập khẩn cấp \(Break-Glass\)/i)).toBeInTheDocument();
    expect(screen.getByText('Phiếu #101')).toBeInTheDocument();
    expect(screen.getByText('Giấy phép #102')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Điền lý do mẫu'));
    fireEvent.click(screen.getByRole('button', { name: /Gửi yêu cầu truy cập/i }));

    expect(mockRequestMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: 1376,
        approverUserId: 2,
        durationMinutes: 60,
      }),
      expect.any(Object)
    );

    fireEvent.click(screen.getByRole('button', { name: /Phê duyệt/i }));
    expect(mockApproveMutate).toHaveBeenCalledWith(101, expect.any(Object));

    fireEvent.click(screen.getByRole('button', { name: /Thu hồi/i }));
    expect(mockRevokeMutate).toHaveBeenCalledWith(102, expect.any(Object));
  });
});
