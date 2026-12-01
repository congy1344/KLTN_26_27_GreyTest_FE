import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { approveTestCases, createTestCase, deleteTestCase, fetchTestCases, generateTestCases, updateTestCase } from '../api/test-case-api';
import type { CreateTestCaseInput, UpdateTestCaseInput } from '../types';
import { invalidateProjectStages, removeCachedById, replaceCachedById } from '../../projects/utils/project-cache';

const key = (projectId: number, servicePath?: string) => ['test-cases', projectId, servicePath ?? 'auto'];
const CASE_DOWNSTREAM_STAGES = ['test-cases', 'unit-tests', 'unit-test-files'] as const;

export function useTestCases(projectId: number, servicePath?: string) {
  return useQuery({
    queryKey: key(projectId, servicePath),
    queryFn: () => fetchTestCases(projectId, servicePath),
    enabled: projectId > 0,
    staleTime: 15_000,
  });
}

export function useGenerateTestCases(projectId: number, servicePath?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (variables?: number | boolean | { planId?: number; resume?: boolean }) => {
      let planId: number | undefined;
      let resume = false;
      if (typeof variables === 'number') {
        planId = variables;
      } else if (typeof variables === 'boolean') {
        resume = variables;
      } else if (variables) {
        planId = variables.planId;
        resume = variables.resume ?? false;
      }
      return generateTestCases(projectId, planId, servicePath, resume);
    },
    onSuccess: () => client.invalidateQueries({
      queryKey: ['generation-progress', projectId, 'TEST_CASE'],
    }),
  });
}

export function useApproveTestCases(projectId: number, servicePath?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => approveTestCases(projectId, servicePath),
    onSuccess: (data) => {
      client.setQueryData(key(projectId, servicePath), data);
      client.setQueryData(['project', projectId], (old: unknown) => {
        if (!old || typeof old !== 'object') return old;
        return { ...old, status: 'CASE_APPROVED' };
      });
      // Chờ cả trạng thái service làm mới xong: trang Unit Test đọc trạng thái service, nếu còn "chờ duyệt" sẽ đẩy ngược về Test Case.
      return invalidateProjectStages(client, projectId, CASE_DOWNSTREAM_STAGES);
    },
  });
}

export function useCreateTestCase(projectId: number, servicePath?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTestCaseInput) => createTestCase(projectId, input, servicePath),
    onSuccess: () => invalidateProjectStages(client, projectId, ['test-cases']),
  });
}

export function useUpdateTestCase(projectId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, input }: { caseId: number; input: UpdateTestCaseInput }) => updateTestCase(caseId, input),
    onSuccess: (updated) => {
      replaceCachedById(client, ['test-cases', projectId], updated);
      // Sửa case đổi status sang PENDING_REVIEW nên danh sách Unit Test đã duyệt, traceability và report cũng đổi theo.
      return invalidateProjectStages(client, projectId, CASE_DOWNSTREAM_STAGES);
    },
  });
}

export function useDeleteTestCase(projectId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (caseId: number) => deleteTestCase(caseId),
    // Xóa case cascade xóa unit test → cập nhật tức thì rồi làm mới mọi cache
    onSuccess: (_data, caseId) => {
      removeCachedById(client, ['test-cases', projectId], caseId);
      return client.invalidateQueries();
    },
  });
}
