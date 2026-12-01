import { useEffect } from 'react';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchCoverageReport, fetchSandboxRun, startCoverageRefinement, startSandboxRun, uploadCoverage } from '../api/coverage-api';
import { invalidateProjectStages } from '../../projects/utils/project-cache';

// Ghi nhớ lượt chạy sandbox đã làm mới cache trên từng QueryClient để chuyển tab không bắn lại 5 lệnh invalidate.
const refreshedSandboxRuns = new WeakMap<QueryClient, Map<number, string>>();

function coverageKey(projectId: number, servicePath?: string) {
  return ['coverage', projectId, servicePath ?? 'auto'];
}

export function useCoverageReport(projectId: number, servicePath?: string) {
  return useQuery({
    queryKey: coverageKey(projectId, servicePath),
    queryFn: () => fetchCoverageReport(projectId, servicePath),
    enabled: projectId > 0,
  });
}

export function useUploadCoverage(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadCoverage(projectId, file, servicePath),
    onSuccess: (report) => {
      queryClient.setQueryData(coverageKey(projectId, servicePath), report);
      // Upload đổi status project sang COVERAGE_ANALYZED → mở khóa và cập nhật tab Report/Traceability
      return invalidateProjectStages(queryClient, projectId, ['coverage']);
    },
  });
}

export function useStartCoverageRefinement(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => startCoverageRefinement(projectId, servicePath),
    onSuccess: () => {
      // Backend tự chạy sandbox sau khi lưu test bổ sung: đọc lại trạng thái và quota ngay.
      return invalidateProjectStages(
        queryClient,
        projectId,
        ['coverage-run', 'coverage', 'test-cases', 'unit-tests', 'unit-test-files'],
        { includeQuota: true },
      );
    },
  });
}

/** Chạy Unit Test trong sandbox trên server; tự hỏi lại trạng thái mỗi 2 giây khi đang chạy. */
export function useSandboxRun(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  const key = ['coverage-run', projectId];
  const state = useQuery({
    queryKey: key,
    queryFn: () => fetchSandboxRun(projectId),
    enabled: projectId > 0,
    refetchInterval: (query) => (query.state.data?.status === 'RUNNING' ? 2000 : false),
  });
  const start = useMutation({
    // repair=true: AI sửa test không đạt rồi chạy lại (tốn quota AI).
    mutationFn: (repair: boolean) => startSandboxRun(projectId, servicePath, repair),
    onSuccess: (data) => queryClient.setQueryData(key, data),
  });
  const status = state.data?.status;
  const signature = state.data
    ? `${state.data.status}:${state.data.tests ?? ''}:${state.data.failed ?? ''}:${state.data.message ?? ''}`
    : '';
  useEffect(() => {
    let seenByProject = refreshedSandboxRuns.get(queryClient);
    if (!seenByProject) {
      seenByProject = new Map<number, string>();
      refreshedSandboxRuns.set(queryClient, seenByProject);
    }
    if (!status || status === 'IDLE' || status === 'RUNNING') {
      if (status === 'RUNNING') seenByProject.delete(projectId);
      return;
    }
    if (seenByProject.get(projectId) === signature) return;
    seenByProject.set(projectId, signature);

    // Lượt xác minh có thể sửa hoặc loại Unit Test (đổi cả traceability, report và quota AI), kể cả khi FAILED.
    queryClient.invalidateQueries({ queryKey: ['unit-tests', projectId] });
    queryClient.invalidateQueries({ queryKey: ['unit-test-files', projectId] });
    queryClient.invalidateQueries({ queryKey: ['traceability', projectId] });
    queryClient.invalidateQueries({ queryKey: ['report', projectId] });
    queryClient.invalidateQueries({ queryKey: ['user', 'quota'] });
    // Chạy xong thì coverage và status project đã đổi ở backend.
    if (status !== 'SUCCEEDED' && status !== 'TESTS_FAILED') return;
    queryClient.invalidateQueries({ queryKey: ['coverage', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project-services', projectId] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  }, [status, signature, projectId, queryClient]);
  return { state: state.data, start };
}
