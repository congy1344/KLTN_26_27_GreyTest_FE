import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Receipt,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '../components/AdminShell';
import { RevenueTrendSection } from '../components/RevenueStackedBarChart';
import { useAdminInvoices, useAdminInvoiceStats } from '../hooks/useAdmin';
import { SelectMenu } from '../../../shared/components/SelectMenu';
import { Tag, type TagTone } from '../../../shared/components/Tag';
import { EmptyState } from '../../../shared/components/EmptyState';
import { getErrorMessage } from '../../../shared/api/api-client';
import { useLanguage } from '../../../shared/i18n/language';
import { InvoiceModal } from '../../payment/components/InvoiceModal';
import { fetchPublicTierPackages } from '../../payment/api/payment-api';
import type { AdminInvoice, AdminInvoiceStatus } from '../types';

const STATUS_STYLE: Record<Exclude<AdminInvoiceStatus, 'PENDING'>, { labelVi: string; labelEn: string; tone: TagTone; icon: typeof CheckCircle2 }> = {
  SUCCESS: { labelVi: 'Thành công', labelEn: 'Paid', tone: 'success', icon: CheckCircle2 },
  FAILED: { labelVi: 'Không thành công', labelEn: 'Failed', tone: 'danger', icon: XCircle },
};

/**
 * Trang Quản lý hóa đơn & đối soát giao dịch thanh toán VNPay dành cho Quản trị viên.
 */
export function AdminInvoicesPage() {
  const { language, t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [tierFilter, setTierFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState<'10' | '20' | '50'>('10');
  const [selectedInvoice, setSelectedInvoice] = useState<AdminInvoice | null>(null);

  const allInvoicesQuery = useAdminInvoices();
  const invoicesQuery = useAdminInvoices(
    statusFilter || undefined,
    tierFilter || undefined,
    searchTerm.trim() || undefined,
  );
  const statsQuery = useAdminInvoiceStats();
  useQuery({
    queryKey: ['public-tier-packages'],
    queryFn: fetchPublicTierPackages,
    staleTime: 30_000,
  });

  const stats = statsQuery.data ?? {
    totalTransactions: 0,
    successCount: 0,
    failedCount: 0,
    pendingCount: 0,
    totalRevenue: 0,
  };
  // Ẩn các đơn PENDING (người dùng thoát ngang trước khi VNPay callback), đồng bộ với PaymentHistory
  const invoices = (invoicesQuery.data ?? []).filter((inv) => inv.status !== 'PENDING');
  const completedTotal = stats.successCount + stats.failedCount;
  const numericPageSize = Number(pageSize) || 10;
  const totalPages = Math.max(1, Math.ceil(invoices.length / numericPageSize));
  const safePage = Math.min(currentPage, totalPages - 1);
  const pageStart = safePage * numericPageSize;
  const paginatedInvoices = invoices.slice(pageStart, pageStart + numericPageSize);

  const formatAmount = (amount: number) =>
    `${amount.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')} đ`;

  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleRefresh = () => {
    void Promise.all([allInvoicesQuery.refetch(), invoicesQuery.refetch(), statsQuery.refetch()]);
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-heading">
              {t('Quản lý hóa đơn & thanh toán', 'Invoices & Payment Transactions')}
            </h1>
            <p className="mt-1 text-sm text-body-subtle">
              {t(
                'Tra cứu hóa đơn điện tử, đối soát giao dịch nâng cấp gói qua cổng VNPay và in biên nhận cho người dùng.',
                'Search electronic invoices, reconcile VNPay subscription payments, and print customer receipts.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={invoicesQuery.isFetching || statsQuery.isFetching}
            className="btn btn-secondary self-start sm:self-center flex items-center gap-2 text-xs font-semibold"
          >
            <RefreshCw size={14} className={invoicesQuery.isFetching ? 'animate-spin' : ''} />
            <span>{t('Làm mới', 'Refresh')}</span>
          </button>
        </div>

        {/* 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-base border border-border-default bg-neutral-primary-soft p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-body-subtle">
              <span>{t('Tổng doanh thu (VNPay)', 'Total Revenue (VNPay)')}</span>
              <CreditCard size={16} className="text-fg-brand-strong" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-heading tabular-nums">
              {formatAmount(stats.totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-body-subtle">
              {t(`Tổng ${completedTotal} giao dịch đã có kết quả`, `${completedTotal} completed transactions`)}
            </p>
          </div>

          <div className="rounded-base border border-border-default bg-neutral-primary-soft p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-body-subtle">
              <span>{t('Hóa đơn thành công', 'Paid Invoices')}</span>
              <CheckCircle2 size={16} className="text-fg-success-strong" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-fg-success-strong tabular-nums">
              {stats.successCount}
            </p>
            <p className="mt-1 text-xs text-body-subtle">
              {t('Đã thanh toán & cấp hạn mức', 'Paid & quota provisioned')}
            </p>
          </div>

          <div className="rounded-base border border-border-default bg-neutral-primary-soft p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-body-subtle">
              <span>{t('Thất bại / Đã hủy', 'Failed / Canceled')}</span>
              <XCircle size={16} className="text-fg-danger-strong" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-heading tabular-nums">
              {stats.failedCount}
            </p>
            <p className="mt-1 text-xs text-body-subtle">
              {t('Giao dịch hủy hoặc lỗi ngân hàng', 'Canceled or bank declined')}
            </p>
          </div>
        </div>

        {/* Biểu đồ thống kê doanh thu theo Ngày / Tháng / Năm (giống thống kê LLM) */}
        <RevenueTrendSection invoices={allInvoicesQuery.data ?? []} />

        {/* Filter Bar */}
        <div className="rounded-base border border-border-default bg-neutral-primary-soft p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_200px]">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-body-subtle" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
                placeholder={t(
                  'Tìm theo mã hóa đơn (INV-...), mã GD VNPay, email hoặc tên khách hàng...',
                  'Search by invoice ID, VNPay txn no, customer email or name...',
                )}
                className="form-input w-full pl-9 text-sm"
              />
            </div>

            <SelectMenu
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(0);
              }}
              aria-label={t('Lọc trạng thái thanh toán', 'Filter by payment status')}
              options={[
                { value: '', label: t('Tất cả trạng thái', 'All statuses') },
                { value: 'SUCCESS', label: t('Thành công (SUCCESS)', 'Paid (SUCCESS)'), tone: 'success' },
                { value: 'FAILED', label: t('Không thành công (FAILED)', 'Failed (FAILED)'), tone: 'danger' },
              ]}
            />

            <SelectMenu
              value={tierFilter}
              onChange={(val) => {
                setTierFilter(val);
                setCurrentPage(0);
              }}
              aria-label={t('Lọc theo gói dịch vụ', 'Filter by plan')}
              options={[
                { value: '', label: t('Tất cả gói trả phí', 'All paid plans') },
                { value: 'PLUS', label: t('Gói PLUS', 'PLUS Plan'), tone: 'brand' },
                { value: 'PRO', label: t('Gói PRO', 'PRO Plan'), tone: 'warning' },
              ]}
            />
          </div>
        </div>

        {/* Error / Loading / Table */}
        {invoicesQuery.isError && (
          <div role="alert" className="rounded-base border border-border-danger-subtle bg-danger-soft p-4 text-sm text-fg-danger-strong">
            {t('Không thể tải danh sách hóa đơn: ', 'Failed to load invoices: ')}
            {getErrorMessage(invoicesQuery.error)}
          </div>
        )}

        <div className="overflow-hidden rounded-base border border-border-default bg-neutral-primary-soft">
          {invoicesQuery.isLoading ? (
            <div className="p-8 text-center text-sm text-body-subtle">
              {t('Đang tải danh sách hóa đơn...', 'Loading invoices...')}
            </div>
          ) : invoices.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Receipt}
                title={t('Chưa có hóa đơn phù hợp', 'No matching invoices')}
                hint={t(
                  'Chưa phát sinh giao dịch thanh toán nào hoặc không có kết quả khớp bộ lọc hiện tại.',
                  'No payment transactions have been recorded yet or none match the current filters.',
                )}
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-border-default-subtle bg-neutral-secondary-soft text-xs font-semibold text-body-subtle">
                    <tr>
                      <th className="px-4 py-3">{t('Mã hóa đơn / VNPay', 'Invoice / VNPay Ref')}</th>
                      <th className="px-4 py-3">{t('Khách hàng', 'Customer')}</th>
                      <th className="px-4 py-3">{t('Gói', 'Plan')}</th>
                      <th className="px-4 py-3 text-right">{t('Số tiền', 'Amount')}</th>
                      <th className="px-4 py-3">{t('Trạng thái', 'Status')}</th>
                      <th className="px-4 py-3">{t('Thời gian', 'Created At')}</th>
                      <th className="px-4 py-3 text-right">{t('Hóa đơn', 'Receipt')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-default-subtle">
                    {paginatedInvoices.map((inv) => {
                      const statusMeta = inv.status === 'SUCCESS' ? STATUS_STYLE.SUCCESS : STATUS_STYLE.FAILED;
                      return (
                        <tr key={inv.id} className="transition-colors hover:bg-neutral-secondary-soft/60">
                          <td className="px-4 py-3 align-middle">
                            <div className="font-mono text-xs font-semibold text-heading">
                              INV-{inv.orderId}
                            </div>
                            <div className="mt-0.5 text-xs text-body-subtle">
                              {inv.vnpBankCode ? `${inv.vnpBankCode}` : 'VNPay'}
                              {inv.vnpTransactionNo ? ` · GD: ${inv.vnpTransactionNo}` : ''}
                            </div>
                          </td>

                          <td className="px-4 py-3 align-middle">
                            <Link
                              to={`/admin/users/${inv.userId}`}
                              className="font-semibold text-heading hover:text-fg-brand-strong hover:underline"
                            >
                              {inv.userFullName || inv.userEmail || `User #${inv.userId}`}
                            </Link>
                            {inv.userEmail && (
                              <div className="text-xs text-body-subtle">{inv.userEmail}</div>
                            )}
                          </td>

                          <td className="px-4 py-3 align-middle">
                            <Tag>{inv.tier}</Tag>
                          </td>

                          <td className="px-4 py-3 align-middle text-right font-semibold text-heading tabular-nums">
                            {formatAmount(inv.amount)}
                          </td>

                          <td className="px-4 py-3 align-middle">
                            <Tag variant="status" tone={statusMeta.tone} icon={statusMeta.icon}>
                              {language === 'vi' ? statusMeta.labelVi : statusMeta.labelEn}
                            </Tag>
                          </td>

                          <td className="px-4 py-3 align-middle text-xs text-body-subtle whitespace-nowrap">
                            {formatDateTime(inv.createdAt)}
                          </td>

                          <td className="px-4 py-3 align-middle text-right">
                            {inv.status === 'SUCCESS' ? (
                              <button
                                type="button"
                                onClick={() => setSelectedInvoice(inv)}
                                className="btn btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                              >
                                <FileText size={13} />
                                <span>{t('Xem & In', 'View & Print')}</span>
                              </button>
                            ) : (
                              <span className="text-xs text-body-subtle">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Thanh phân trang đồng bộ chuẩn Admin */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default bg-neutral-primary-soft px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-body-subtle">
                  <span>
                    {language === 'vi'
                      ? `Hiển thị ${pageStart + 1}–${Math.min(pageStart + numericPageSize, invoices.length)} / ${invoices.length} giao dịch (Trang ${safePage + 1} / ${totalPages})`
                      : `Showing ${pageStart + 1}–${Math.min(pageStart + numericPageSize, invoices.length)} of ${invoices.length} transactions (Page ${safePage + 1} of ${totalPages})`}
                  </span>
                  <div className="w-[120px]">
                    <SelectMenu
                      value={pageSize}
                      onChange={(val) => {
                        setPageSize(val);
                        setCurrentPage(0);
                      }}
                      aria-label={t('Số dòng mỗi trang', 'Rows per page')}
                      options={[
                        { value: '10', label: t('10 / trang', '10 / page') },
                        { value: '20', label: t('20 / trang', '20 / page') },
                        { value: '50', label: t('50 / trang', '50 / page') },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn btn-secondary px-3 py-1 text-xs"
                    disabled={safePage <= 0}
                    onClick={() => setCurrentPage((p) => Math.max(Math.min(p, totalPages - 1) - 1, 0))}
                  >
                    {t('Trang trước', 'Previous')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary px-3 py-1 text-xs"
                    disabled={safePage + 1 >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages - 1))}
                  >
                    {t('Trang sau', 'Next')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal xem & in hóa đơn điện tử */}
      <InvoiceModal
        open={Boolean(selectedInvoice)}
        transaction={
          selectedInvoice
            ? {
                id: selectedInvoice.id,
                userId: selectedInvoice.userId,
                orderId: selectedInvoice.orderId,
                tier: selectedInvoice.tier,
                amount: selectedInvoice.amount,
                status: selectedInvoice.status,
                vnpTxnRef: selectedInvoice.vnpTxnRef ?? undefined,
                vnpTransactionNo: selectedInvoice.vnpTransactionNo ?? undefined,
                vnpBankCode: selectedInvoice.vnpBankCode ?? undefined,
                vnpResponseCode: selectedInvoice.vnpResponseCode ?? undefined,
                createdAt: selectedInvoice.createdAt,
                updatedAt: selectedInvoice.updatedAt ?? undefined,
              }
            : null
        }
        user={
          selectedInvoice
            ? {
                id: selectedInvoice.userId,
                email: selectedInvoice.userEmail ?? '—',
                fullName: selectedInvoice.userFullName ?? t('Khách hàng', 'Customer'),
                phoneNumber: selectedInvoice.userPhoneNumber ?? undefined,
                role: 'USER',
                tier: selectedInvoice.tier,
              }
            : null
        }
        onClose={() => setSelectedInvoice(null)}
      />
    </AdminShell>
  );
}
