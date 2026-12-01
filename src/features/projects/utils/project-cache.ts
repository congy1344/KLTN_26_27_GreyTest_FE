import type { QueryClient } from '@tanstack/react-query';

export type ProjectArtifactStage =
  | 'business-rules'
  | 'test-plans'
  | 'test-cases'
  | 'unit-tests'
  | 'unit-test-files'
  | 'coverage'
  | 'coverage-run';

/**
 * Đồng bộ cache React Query giữa các bước quy trình để thao tác thêm/sửa/xóa/duyệt/cập nhật source
 * hiển thị tức thì trên mọi scope servicePath mà không cần tải lại trang (F5).
 */
export function replaceCachedById<T extends { id: number }>(
  queryClient: QueryClient,
  prefixKey: readonly unknown[],
  updated: T,
) {
  queryClient.setQueriesData<T[]>({ queryKey: prefixKey }, (items) =>
    Array.isArray(items) ? items.map((item) => (item.id === updated.id ? updated : item)) : items,
  );
}

export function removeCachedById<T extends { id: number }>(
  queryClient: QueryClient,
  prefixKey: readonly unknown[],
  id: number,
) {
  queryClient.setQueriesData<T[]>({ queryKey: prefixKey }, (items) =>
    Array.isArray(items) ? items.filter((item) => item.id !== id) : items,
  );
}

export function invalidateProjectStages(
  queryClient: QueryClient,
  projectId: number,
  stages: readonly ProjectArtifactStage[],
  options?: { includeQuota?: boolean },
) {
  const tasks = [
    queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
    queryClient.invalidateQueries({ queryKey: ['project-services', projectId] }),
    queryClient.invalidateQueries({ queryKey: ['projects'] }),
    queryClient.invalidateQueries({ queryKey: ['traceability', projectId] }),
    queryClient.invalidateQueries({ queryKey: ['report', projectId] }),
    ...stages.map((stage) => queryClient.invalidateQueries({ queryKey: [stage, projectId] })),
  ];
  if (options?.includeQuota) {
    tasks.push(queryClient.invalidateQueries({ queryKey: ['user', 'quota'] }));
  }
  return Promise.all(tasks);
}

export function invalidateProjectSourceUpdate(queryClient: QueryClient, projectId: number) {
  return Promise.all([
    invalidateProjectStages(queryClient, projectId, [
      'business-rules',
      'test-plans',
      'test-cases',
      'unit-tests',
      'unit-test-files',
      'coverage',
      'coverage-run',
    ]),
    queryClient.invalidateQueries({ queryKey: ['source-updates', projectId] }),
    queryClient.invalidateQueries({ queryKey: ['analysis', projectId] }),
    queryClient.invalidateQueries({ queryKey: ['existing-tests', projectId] }),
  ]);
}
