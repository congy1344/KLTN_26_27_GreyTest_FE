import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptBusinessRuleSuggestion,
  approveBusinessRules,
  createBusinessRule,
  deleteBusinessRule,
  fetchBusinessRules,
  generateBusinessRules,
  reviewBusinessRules,
  updateBusinessRule,
} from '../api/business-rule-api';
import type { BusinessRule } from '../types';
import { invalidateProjectStages, removeCachedById, replaceCachedById } from '../../projects/utils/project-cache';

function rulesKey(projectId: number, servicePath?: string) {
  return ['business-rules', projectId, servicePath ?? 'auto'];
}

const RULE_CASCADE_STAGES = [
  'business-rules',
  'test-plans',
  'test-cases',
  'unit-tests',
  'unit-test-files',
  'coverage',
] as const;

export function useBusinessRules(projectId: number, servicePath?: string) {
  return useQuery({
    queryKey: rulesKey(projectId, servicePath),
    queryFn: () => fetchBusinessRules(projectId, servicePath),
    enabled: projectId > 0,
    staleTime: 15_000,
  });
}

export function useCreateBusinessRules(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ methodId, descriptions, sourceBranchId }: {
      methodId: number;
      descriptions: string[];
      sourceBranchId: string | null;
    }) => {
      if (sourceBranchId && descriptions.length !== 1) {
        throw new Error('Mỗi quyết định source chỉ được liên kết với một Business Rule.');
      }
      const created = [];
      for (const description of descriptions) {
        created.push(await createBusinessRule(projectId, methodId, description, sourceBranchId, servicePath));
      }
      return created;
    },
    onSuccess: () => invalidateProjectStages(queryClient, projectId, ['business-rules', 'coverage']),
  });
}

export function useUpdateBusinessRule(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rule, description }: { rule: BusinessRule; description: string }) => updateBusinessRule(rule, description),
    onSuccess: (updated) => {
      replaceCachedById(queryClient, ['business-rules', projectId], updated);
      // Sửa BR có thể đã xóa Plan phủ nó cùng Case, Unit Test và làm đổi chuỗi truy vết.
      return invalidateProjectStages(queryClient, projectId, RULE_CASCADE_STAGES);
    },
  });
}

export function useAcceptBusinessRuleSuggestion(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ruleId: number) => acceptBusinessRuleSuggestion(ruleId),
    onSuccess: (updated) => {
      replaceCachedById(queryClient, ['business-rules', projectId], updated);
      return invalidateProjectStages(queryClient, projectId, RULE_CASCADE_STAGES);
    },
  });
}

export function useDeleteBusinessRule(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ruleId: number) => deleteBusinessRule(ruleId),
    // Xóa BR cascade xóa Plan/Case/Unit Test → cập nhật tức thì danh sách rồi làm mới mọi cache
    onSuccess: (_data, ruleId) => {
      removeCachedById(queryClient, ['business-rules', projectId], ruleId);
      return queryClient.invalidateQueries();
    },
  });
}

export function useGenerateBusinessRules(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (resume?: boolean) => generateBusinessRules(projectId, servicePath, resume),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['generation-progress', projectId, 'BUSINESS_RULE'] });
    },
  });
}

export function useReviewBusinessRules(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => reviewBusinessRules(projectId, servicePath),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['business-rules', projectId] }),
      queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
      queryClient.invalidateQueries({ queryKey: ['project-services', projectId] }),
      queryClient.invalidateQueries({ queryKey: ['user', 'quota'] }),
    ]),
  });
}

export function useApproveBusinessRules(projectId: number, servicePath?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => approveBusinessRules(projectId, servicePath),
    onSuccess: (approved) => {
      queryClient.setQueryData(rulesKey(projectId, servicePath), approved);
      return invalidateProjectStages(queryClient, projectId, ['business-rules', 'coverage']);
    },
  });
}
