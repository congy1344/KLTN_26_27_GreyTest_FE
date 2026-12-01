import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveTestPlans,
  createTestPlan,
  deleteTestPlan,
  fetchTestPlans,
  generateTestPlans,
  updateTestPlan,
} from '../api/test-plan-api';
import type { CreateTestPlanInput } from '../types';
import { invalidateProjectStages, removeCachedById, replaceCachedById } from '../../projects/utils/project-cache';

function plansKey(projectId: number, servicePath?: string) {
  return ['test-plans', projectId, servicePath ?? 'auto'];
}

const PLAN_DOWNSTREAM_STAGES = [
  'test-plans',
  'test-cases',
  'unit-tests',
  'unit-test-files',
] as const;

export function useTestPlans(projectId: number, servicePath?: string) {
  return useQuery({
    queryKey: plansKey(projectId, servicePath),
    queryFn: () => fetchTestPlans(projectId, servicePath),
    enabled: projectId > 0,
    staleTime: 15_000,
  });
}

export function useCreateTestPlan(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTestPlanInput) => createTestPlan(projectId, input, servicePath),
    onSuccess: () => invalidateProjectStages(queryClient, projectId, ['test-plans']),
  });
}

export function useGenerateTestPlans(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (resume?: boolean) => generateTestPlans(projectId, servicePath, Boolean(resume)),
    onSuccess: () => queryClient.invalidateQueries({
      queryKey: ['generation-progress', projectId, 'TEST_PLAN'],
    }),
  });
}

export function useApproveTestPlans(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => approveTestPlans(projectId, servicePath),
    onSuccess: (approved) => {
      queryClient.setQueryData(plansKey(projectId, servicePath), approved);
      return invalidateProjectStages(queryClient, projectId, PLAN_DOWNSTREAM_STAGES);
    },
  });
}

export function useUpdateTestPlan(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, input }: { planId: number; input: CreateTestPlanInput }) => updateTestPlan(planId, input),
    onSuccess: (updated) => {
      replaceCachedById(queryClient, ['test-plans', projectId], updated);
      return invalidateProjectStages(queryClient, projectId, PLAN_DOWNSTREAM_STAGES);
    },
  });
}

export function useDeleteTestPlan(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: number) => deleteTestPlan(planId),
    // Xóa plan cascade xóa case/unit test → cập nhật tức thì rồi làm mới mọi cache
    onSuccess: (_data, planId) => {
      removeCachedById(queryClient, ['test-plans', projectId], planId);
      return queryClient.invalidateQueries();
    },
  });
}
