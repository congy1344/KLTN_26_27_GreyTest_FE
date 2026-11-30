import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderKanban,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlock,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { getErrorMessage } from '../../../shared/api/api-client';
import { EmptyState } from '../../../shared/components/EmptyState';
import { GlassCard } from '../../../shared/components/GlassCard';
import { Tag } from '../../../shared/components/Tag';
import { useLanguage } from '../../../shared/i18n/language';
import { useCurrentUser } from '../../auth/hooks/useAuth';
import { AdminShell } from '../components/AdminShell';
import {
  useActiveBreakGlass,
  useAdminUsers,
  useBreakGlassMutations,
  usePendingBreakGlass,
} from '../hooks/useAdmin';

const SAMPLE_REASON =
  'Khách hàng yêu cầu hỗ trợ kỹ thuật để kiểm tra lỗi phân tích mã nguồn và sinh Unit Test trên dự án.';

/**
 * Trang quản trị quyền truy cập khẩn cấp (Break-Glass Access Control).
 * Thực thi nguyên tắc Zero-Trust và phân tách nhiệm vụ (Separation of Duty).
 */
export function AdminBreakGlassPage() {
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const { data: currentUser } = useCurrentUser();

  const pendingQuery = usePendingBreakGlass();
  const activeQuery = useActiveBreakGlass();
  const adminsQuery = useAdminUsers({ page: 0, size: 50, role: 'ADMIN' });
  const mutations = useBreakGlassMutations();

  const initialProjectId = searchParams.get('projectId') ?? '';
  const [projectIdInput, setProjectIdInput] = useState(initialProjectId);
  const [approverIdInput, setApproverIdInput] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [reason, setReason] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const paramId = searchParams.get('projectId');
    if (paramId) {
      setProjectIdInput(paramId);
    }
  }, [searchParams]);

  const adminList = useMemo(() => adminsQuery.data?.content ?? [], [adminsQuery.data]);

  const adminNameMap = useMemo(() => {
    const map = new Map<number, string>();
    adminList.forEach((a) => {
      map.set(a.id, `${a.fullName || a.email} (#${a.id})`);
    });
    if (currentUser && !map.has(currentUser.id)) {
      map.set(currentUser.id, `${currentUser.fullName || currentUser.email} (#${currentUser.id})`);
    }
    return map;
  }, [adminList, currentUser]);

  useEffect(() => {
    if (!approverIdInput && adminList.length > 0) {
      const otherAdmin = adminList.find((a) => a.id !== currentUser?.id);
      if (otherAdmin) {
        setApproverIdInput(String(otherAdmin.id));
      } else if (adminList[0]) {
        setApproverIdInput(String(adminList[0].id));
      }
    }
  }, [adminList, approverIdInput, currentUser?.id]);

  const formatAdminLabel = (id: number) => adminNameMap.get(id) || `Admin #${id}`;

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedbackBanner(null);

    const projectId = Number(projectIdInput);
    const approverUserId = Number(approverIdInput);
    const duration = Number(durationMinutes);

    if (!Number.isFinite(projectId) || projectId <= 0) {
      setFeedbackBanner({ type: 'error', message: 'Vui lòng nhập Mã dự án (Project ID) hợp lệ.' });
      return;
    }
    if (!Number.isFinite(approverUserId) || approverUserId <= 0) {
      setFeedbackBanner({ type: 'error', message: 'Vui lòng chọn Quản trị viên phê duyệt.' });
      return;
    }
    if (reason.trim().length < 10) {
      setFeedbackBanner({ type: 'error', message: 'Lý do yêu cầu phải từ 10 đến 500 ký tự.' });
      return;
    }

    mutations.request.mutate(
      {
        projectId,
        approverUserId,
        reason: reason.trim(),
        durationMinutes: duration,
      },
      {
        onSuccess: (grant) => {
          setFeedbackBanner({
            type: 'success',
            message: `Đã tạo yêu cầu truy cập #${grant.id} cho Dự án #${grant.projectId} (Trạng thái: PENDING - chờ phê duyệt).`,
          });
          setReason('');
        },
        onError: (err) => {
          setFeedbackBanner({
            type: 'error',
            message: getErrorMessage(err),
          });
        },
      }
    );
  };

  const handleApprove = (grantId: number) => {
    setFeedbackBanner(null);
    mutations.approve.mutate(grantId, {
      onSuccess: (grant) => {
        setFeedbackBanner({
          type: 'success',
          message: `Đã phê duyệt yêu cầu #${grant.id} cho Dự án #${grant.projectId} (${grant.durationMinutes} phút).`,
        });
      },
      onError: (err) => {
        setFeedbackBanner({
          type: 'error',
          message: getErrorMessage(err),
        });
      },
    });
  };

  const handleRevoke = (grantId: number) => {
    setFeedbackBanner(null);
    mutations.revoke.mutate(grantId, {
      onSuccess: () => {
        setFeedbackBanner({
          type: 'success',
          message: `Đã thu hồi quyền truy cập (Yêu cầu #${grantId}).`,
        });
      },
      onError: (err) => {
        setFeedbackBanner({
          type: 'error',
          message: getErrorMessage(err),
        });
      },
    });
  };

  const pendingList = pendingQuery.data ?? [];
  const activeList = activeQuery.data ?? [];

  return (
    <AdminShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-body-subtle hover:text-heading transition-colors"
        >
          <ArrowLeft size={14} />
          <span>{language === 'vi' ? 'Quay lại Dashboard' : 'Back to Dashboard'}</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            void pendingQuery.refetch();
            void activeQuery.refetch();
          }}
          className="btn btn-secondary px-2.5 py-1 text-xs flex items-center gap-1.5"
        >
          <RefreshCw
            size={13}
            className={pendingQuery.isFetching || activeQuery.isFetching ? 'animate-spin' : ''}
          />
          <span>{language === 'vi' ? 'Làm mới' : 'Refresh'}</span>
        </button>
      </div>

      {/* Header Banner */}
      <GlassCard className="mb-5 border-l-4 border-l-brand">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-base bg-brand-softer text-fg-brand-strong">
              <ShieldAlert size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-heading">
                  {language === 'vi'
                    ? 'Quyền truy cập khẩn cấp (Break-Glass)'
                    : 'Emergency Access Control (Break-Glass)'}
                </h1>
                <Tag variant="status" tone="brand" icon={Lock}>
                  Zero-Trust
                </Tag>
              </div>
              <p className="mt-0.5 text-xs text-body-subtle">
                {language === 'vi'
                  ? 'Quản lý quyền truy cập tạm thời vào dự án khách hàng theo nguyên tắc phân tách nhiệm vụ (Separation of Duty).'
                  : 'Time-boxed emergency project access under strict separation of duties.'}
              </p>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Metrics Row */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <GlassCard className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-base bg-warning-soft text-fg-warning">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-body-subtle whitespace-nowrap">Yêu cầu chờ duyệt</p>
            <p className="text-xl font-bold text-heading">{pendingList.length}</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-base bg-success-soft text-fg-success">
            <Unlock size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-body-subtle whitespace-nowrap">Phiên đang hiệu lực</p>
            <p className="text-xl font-bold text-heading">{activeList.length}</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-base bg-brand-softer text-fg-brand-strong">
            <KeyRound size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-body-subtle whitespace-nowrap">Tài khoản hiện tại</p>
            <p className="text-sm font-bold text-heading truncate">
              {currentUser ? `${currentUser.email} (#${currentUser.id})` : '—'}
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          role="alert"
          className={`mb-5 flex items-start justify-between gap-3 rounded-base border p-3.5 text-xs font-medium ${feedbackBanner.type === 'success'
            ? 'border-success-subtle bg-success-soft text-fg-success'
            : 'border-danger-subtle bg-danger-soft text-fg-danger-strong'
            }`}
        >
          <div className="flex items-start gap-2.5">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
            )}
            <span className="leading-relaxed">{feedbackBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-xs opacity-75 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.45fr]">
        {/* Left: Request Form */}
        <GlassCard>
          <div className="border-b border-border-default pb-3">
            <h2 className="text-base font-bold text-heading flex items-center gap-2">
              <ShieldCheck size={18} className="text-fg-brand-strong" />
              <span>Tạo yêu cầu truy cập</span>
            </h2>
          </div>

          <form onSubmit={handleRequestSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="bg-project-id" className="block text-xs font-semibold text-heading mb-1">
                Mã dự án (Project ID) *
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="bg-project-id"
                  type="number"
                  min={1}
                  required
                  value={projectIdInput}
                  onChange={(e) => setProjectIdInput(e.target.value)}
                  placeholder="Ví dụ: 1376"
                  className="form-input w-full text-xs"
                />
                {projectIdInput && Number(projectIdInput) > 0 && (
                  <Link
                    to={`/projects/${Number(projectIdInput)}/business-rules`}
                    className="btn btn-secondary shrink-0 px-2.5 py-2 text-xs flex items-center gap-1"
                    title="Mở dự án"
                  >
                    <ExternalLink size={13} />
                    <span>Mở dự án</span>
                  </Link>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="bg-approver-id" className="block text-xs font-semibold text-heading mb-1">
                Người phê duyệt *
              </label>
              <select
                id="bg-approver-id"
                value={approverIdInput}
                onChange={(e) => setApproverIdInput(e.target.value)}
                className="form-input w-full text-xs"
                required
              >
                <option value="">-- Chọn Quản trị viên phê duyệt --</option>
                {adminList.map((admin) => {
                  const isSelf = admin.id === currentUser?.id;
                  return (
                    <option key={admin.id} value={String(admin.id)}>
                      {admin.fullName || admin.email} (#{admin.id})
                      {isSelf ? ' [Tài khoản hiện tại]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="bg-duration" className="block text-xs font-semibold text-heading mb-1">
                Thời hạn cấp quyền *
              </label>
              <select
                id="bg-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="form-input w-full text-xs"
              >
                <option value="15">15 phút</option>
                <option value="30">30 phút</option>
                <option value="60">60 phút (Mặc định)</option>
                <option value="120">120 phút (Tối đa)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="bg-reason" className="block text-xs font-semibold text-heading">
                  Lý do yêu cầu *
                </label>
                <button
                  type="button"
                  onClick={() => setReason(SAMPLE_REASON)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-fg-brand-strong hover:underline"
                >
                  <Sparkles size={12} />
                  <span>Điền lý do mẫu</span>
                </button>
              </div>
              <textarea
                id="bg-reason"
                rows={3}
                required
                minLength={10}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập lý do cần kiểm tra dự án..."
                className="form-input w-full text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={mutations.request.isPending}
              className="btn btn-brand w-full py-2.5 text-xs font-bold flex items-center justify-center gap-2"
            >
              <ShieldAlert size={15} />
              <span>
                {mutations.request.isPending
                  ? 'Đang gửi yêu cầu...'
                  : 'Gửi yêu cầu truy cập'}
              </span>
            </button>
          </form>
        </GlassCard>

        {/* Right: Pending Requests & Active Grants */}
        <div className="space-y-5">
          {/* Pending Approvals */}
          <GlassCard>
            <div className="border-b border-border-default pb-3">
              <h2 className="text-base font-bold text-heading flex items-center gap-2">
                <UserCheck size={18} className="text-fg-warning" />
                <span>Yêu cầu chờ phê duyệt ({pendingList.length})</span>
              </h2>
            </div>

            <div className="mt-4 space-y-3">
              {pendingList.map((item) => (
                <div
                  key={item.id}
                  className="rounded-base border border-border-default bg-neutral-primary-soft p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-heading">Phiếu #{item.id}</span>
                      <Tag variant="status" tone="warning" icon={Clock}>
                        PENDING ({item.durationMinutes}p)
                      </Tag>
                      <Tag variant="status" tone="brand" icon={FolderKanban}>
                        Dự án #{item.projectId}
                      </Tag>
                    </div>

                    <div className="flex items-center gap-2">
                      {(() => {
                        const isSelfRequest = currentUser?.id === item.adminUserId;
                        return (
                          <button
                            type="button"
                            disabled={mutations.approve.isPending || isSelfRequest}
                            title={isSelfRequest ? 'Không thể tự phê duyệt yêu cầu của chính mình (Separation of Duty)' : 'Phê duyệt yêu cầu'}
                            onClick={() => handleApprove(item.id)}
                            className="btn btn-brand px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <CheckCircle2 size={13} />
                            <span>Phê duyệt</span>
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        disabled={mutations.revoke.isPending}
                        onClick={() => handleRevoke(item.id)}
                        className="btn btn-secondary px-2.5 py-1.5 text-xs text-fg-danger-strong hover:bg-danger-soft flex items-center gap-1"
                      >
                        <XCircle size={13} />
                        <span>Hủy</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2 text-xs text-body-subtle">
                    <div>
                      <span className="font-semibold text-heading">Người yêu cầu: </span>
                      <span>{formatAdminLabel(item.adminUserId)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-heading">Người duyệt: </span>
                      <span>{formatAdminLabel(item.approverUserId)}</span>
                    </div>
                  </div>

                  <p className="mt-2 rounded-control bg-neutral-secondary-soft p-2 text-xs text-body">
                    <span className="font-semibold text-heading">Lý do: </span>
                    {item.reason}
                  </p>
                </div>
              ))}

              {!pendingList.length && (
                <EmptyState
                  icon={Clock}
                  title="Không có yêu cầu nào đang chờ duyệt"
                  minHeight="min-h-[140px]"
                />
              )}
            </div>
          </GlassCard>

          {/* Active Grants */}
          <GlassCard>
            <div className="border-b border-border-default pb-3">
              <h2 className="text-base font-bold text-heading flex items-center gap-2">
                <Unlock size={18} className="text-fg-success" />
                <span>Phiên truy cập đang hiệu lực ({activeList.length})</span>
              </h2>
            </div>

            <div className="mt-4 space-y-3">
              {activeList.map((grant) => (
                <div
                  key={grant.id}
                  className="rounded-base border border-success-subtle bg-success-soft/20 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-heading">Giấy phép #{grant.id}</span>
                      <Tag variant="status" tone="success" icon={CheckCircle2}>
                        ACTIVE ({grant.durationMinutes}p)
                      </Tag>
                      <Tag variant="status" tone="brand" icon={FolderKanban}>
                        Dự án #{grant.projectId}
                      </Tag>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/projects/${grant.projectId}/business-rules`}
                        className="btn btn-brand px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <ExternalLink size={13} />
                        <span>Mở dự án #{grant.projectId}</span>
                      </Link>

                      <button
                        type="button"
                        disabled={mutations.revoke.isPending}
                        onClick={() => handleRevoke(grant.id)}
                        className="btn btn-secondary px-2.5 py-1.5 text-xs text-fg-danger-strong hover:bg-danger-soft flex items-center gap-1"
                      >
                        <XCircle size={13} />
                        <span>Thu hồi</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2 text-xs text-body-subtle">
                    <div>
                      <span className="font-semibold text-heading">Cấp cho: </span>
                      <span>{formatAdminLabel(grant.adminUserId)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-heading">Duyệt bởi: </span>
                      <span>{formatAdminLabel(grant.approverUserId)}</span>
                    </div>
                    {grant.expiresAt && (
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-heading">Tự động hết hạn lúc: </span>
                        <span className="font-semibold text-fg-warning">
                          {new Date(grant.expiresAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 rounded-control bg-neutral-secondary-soft p-2 text-xs text-body">
                    <span className="font-semibold text-heading">Lý do: </span>
                    {grant.reason}
                  </p>
                </div>
              ))}

              {!activeList.length && (
                <EmptyState
                  icon={Lock}
                  title="Không có phiên truy cập nào đang mở"
                  minHeight="min-h-[140px]"
                />
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </AdminShell>
  );
}
