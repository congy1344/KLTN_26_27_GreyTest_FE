// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GenerationProgress, GenerationProgressStage } from '../types/generation-progress';
import { useGenerationProgress } from './useGenerationProgress';

const mocks = vi.hoisted(() => ({
  cancelProgress: vi.fn(),
  fetchProgress: vi.fn(),
  pauseProgress: vi.fn(),
  pauseOnUnload: vi.fn(),
}));

vi.mock('../api/generation-progress-api', () => ({
  cancelGenerationProgress: mocks.cancelProgress,
  fetchGenerationProgress: mocks.fetchProgress,
  pauseGenerationProgress: mocks.pauseProgress,
  pauseGenerationOnUnload: mocks.pauseOnUnload,
}));

const running: GenerationProgress = {
  stage: 'TEST_CASE', status: 'RUNNING', percent: 50,
  completedSteps: 1, totalSteps: 2,
  steps: [
    { order: 1, label: 'Sinh Test Case - batch 1/1', status: 'COMPLETED', percent: 100 },
    { order: 2, label: 'Kiểm tra và lưu Test Case', status: 'RUNNING', percent: 0 },
  ],
  logs: [{ timestamp: '2026-08-14T12:00:00Z', message: 'Đã xử lý batch 1/1.' }],
};

const completed: GenerationProgress = {
  ...running, status: 'COMPLETED', percent: 100, completedSteps: 2,
  steps: running.steps.map((step) => ({ ...step, status: 'COMPLETED', percent: 100 })),
  logs: [...running.logs, { timestamp: '2026-08-14T12:00:02Z', message: 'Hoàn tất.' }],
};

const failed: GenerationProgress = {
  ...completed, status: 'FAILED', percent: 65,
  logs: [...completed.logs, { timestamp: '2026-08-14T12:00:03Z', message: 'Batch cuối thất bại.' }],
};

const idle = (stage: GenerationProgressStage): GenerationProgress => ({
  stage, status: 'IDLE', percent: 0,
  completedSteps: 0, totalSteps: 0, steps: [], logs: [],
});

describe('useGenerationProgress', () => {
  it('refreshes saved artifacts and stops tracking when generation ends partially', async () => {
    mocks.fetchProgress.mockImplementation((_id: number, stage: GenerationProgressStage) => Promise.resolve(
      stage === 'TEST_CASE' ? { ...failed, status: 'PARTIAL' } : idle(stage),
    ));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_CASE', active),
      { initialProps: { active: true }, wrapper },
    );
    await waitFor(() => expect(result.current.data?.status).toBe('PARTIAL'));
    expect(invalidate).toHaveBeenCalled();
    expect(result.current.projectRunning).toBe(false);
    rerender({ active: false });
    await waitFor(() => expect(result.current.showProgress).toBe(false), { timeout: 7_000 });
  }, 10_000);
  afterEach(() => vi.clearAllMocks());

  it('continues tracking after the mutation settles and retains the terminal snapshot', async () => {
    let currentStageCalls = 0;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_CASE') return Promise.resolve(idle(stage));
      currentStageCalls += 1;
      return Promise.resolve(currentStageCalls === 1 ? running : completed);
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_CASE', active),
      { initialProps: { active: true }, wrapper },
    );

    await waitFor(() => expect(result.current.data?.status).toBe('RUNNING'));
    rerender({ active: false });
    expect(result.current.showProgress).toBe(true);

    await act(async () => { await result.current.refetch(); });

    await waitFor(() => expect(result.current.data?.status).toBe('COMPLETED'));
    expect(result.current.showProgress).toBe(true);
    expect(result.current.data?.percent).toBe(100);
  });

  it('stops tracking when the settled mutation never started backend progress', async () => {
    mocks.fetchProgress.mockResolvedValue({
      stage: 'TEST_CASE', status: 'IDLE', percent: 0,
      completedSteps: 0, totalSteps: 0, steps: [], logs: [],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_CASE', active),
      { initialProps: { active: true }, wrapper },
    );

    await waitFor(() => expect(result.current.data?.status).toBe('IDLE'));
    rerender({ active: false });

    await waitFor(() => expect(result.current.showProgress).toBe(false), { timeout: 3_000 });
  });

  it('stops tracking after the progress endpoint fails', async () => {
    mocks.fetchProgress.mockRejectedValue(new Error('Network unavailable'));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_CASE', active),
      { initialProps: { active: true }, wrapper },
    );

    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 3_000 });
    rerender({ active: false });

    await waitFor(() => expect(result.current.showProgress).toBe(false), { timeout: 3_000 });
  });

  it('recovers polling from a temporary progress error while generation is active', async () => {
    let currentStageCalls = 0;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_CASE') return Promise.resolve(idle(stage));
      currentStageCalls += 1;
      return currentStageCalls < 3
        ? Promise.reject(new Error('Temporary error'))
        : Promise.resolve(running);
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => useGenerationProgress(7, 'TEST_CASE', true),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data?.status).toBe('RUNNING'), { timeout: 4_000 });
    expect(currentStageCalls).toBe(3);
  });

  it('reports an active job from another workflow stage', async () => {
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => (
      Promise.resolve(stage === 'TEST_PLAN'
        ? { ...running, stage: 'TEST_PLAN' as const }
        : idle(stage))
    ));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () => useGenerationProgress(7, 'BUSINESS_RULE', false),
      { wrapper },
    );

    await waitFor(() => expect(result.current.projectRunning).toBe(true));
    expect(result.current.projectProgress?.stage).toBe('TEST_PLAN');
  });

  it('invalidates artifact queries when a later batch fails after partial persistence', async () => {
    let siblingFailed = false;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_PLAN') return Promise.resolve(idle(stage));
      return Promise.resolve(siblingFailed
        ? { ...failed, stage: 'TEST_PLAN' as const }
        : { ...running, stage: 'TEST_PLAN' as const });
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['test-plans', 7], ['partial']);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => useGenerationProgress(7, 'BUSINESS_RULE', false),
      { wrapper },
    );
    await waitFor(() => expect(result.current.projectProgress?.status).toBe('RUNNING'));

    siblingFailed = true;
    await act(async () => {
      await client.refetchQueries({ queryKey: ['generation-progress', 7, 'TEST_PLAN'], exact: true });
    });

    await waitFor(() => expect(result.current.projectProgress?.status).toBe('FAILED'));
    await waitFor(() => expect(client.getQueryState(['test-plans', 7])?.isInvalidated).toBe(true));
  });

  it('retains sibling completion and invalidates artifact queries', async () => {
    let siblingCompleted = false;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_PLAN') return Promise.resolve(idle(stage));
      return Promise.resolve(siblingCompleted
        ? { ...completed, stage: 'TEST_PLAN' as const }
        : { ...running, stage: 'TEST_PLAN' as const });
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['test-plans', 7], ['stale']);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => useGenerationProgress(7, 'BUSINESS_RULE', false),
      { wrapper },
    );
    await waitFor(() => expect(result.current.projectProgress?.status).toBe('RUNNING'));

    siblingCompleted = true;
    await act(async () => {
      await client.refetchQueries({ queryKey: ['generation-progress', 7, 'TEST_PLAN'], exact: true });
    });

    await waitFor(() => expect(result.current.projectProgress?.status).toBe('COMPLETED'));
    await waitFor(() => expect(client.getQueryState(['test-plans', 7])?.isInvalidated).toBe(true));
  });

  it('calls pauseGenerationOnUnload when beforeunload or pagehide fires while active', async () => {
    mocks.fetchProgress.mockResolvedValue(running);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { unmount } = renderHook(
      () => useGenerationProgress(7, 'TEST_CASE', true),
      { wrapper },
    );

    window.dispatchEvent(new Event('beforeunload'));
    expect(mocks.pauseOnUnload).toHaveBeenCalledWith(7, 'TEST_CASE');

    unmount();
  });

  it('automatically advances projectProgress when backend transitions from finished stage to sibling stage while active', async () => {
    let tpCallCount = 0;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage === 'BUSINESS_RULE') {
        return Promise.resolve({ ...completed, stage: 'BUSINESS_RULE' as const });
      }
      if (stage === 'TEST_PLAN') {
        tpCallCount += 1;
        return Promise.resolve(tpCallCount >= 2
          ? { ...running, stage: 'TEST_PLAN' as const }
          : idle(stage));
      }
      return Promise.resolve(idle(stage));
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () => useGenerationProgress(7, 'BUSINESS_RULE', true),
      { wrapper },
    );

    // Ban đầu BUSINESS_RULE đã xong, nhưng vì active=true nên siblingQueries tiếp tục poll
    // Khi TEST_PLAN bắt đầu RUNNING, hook tự phát hiện và chuyển projectProgress sang TEST_PLAN
    await waitFor(() => {
      expect(result.current.projectProgress?.stage).toBe('TEST_PLAN');
      expect(result.current.projectProgress?.status).toBe('RUNNING');
    }, { timeout: 5_000 });
  });

  it('selects latest completed stage in pipeline order instead of stale previous stage when next stage is idle', async () => {
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage === 'BUSINESS_RULE') return Promise.resolve({ ...completed, stage: 'BUSINESS_RULE' as const });
      if (stage === 'TEST_PLAN') return Promise.resolve({ ...completed, stage: 'TEST_PLAN' as const });
      return Promise.resolve(idle(stage));
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () => useGenerationProgress(7, 'TEST_CASE', true),
      { wrapper },
    );

    // Khi TEST_CASE là IDLE và TEST_PLAN đã xong, hook hiển thị TEST_PLAN thay vì lùi về BUSINESS_RULE
    await waitFor(() => {
      expect(result.current.projectProgress?.stage).toBe('TEST_PLAN');
      expect(result.current.projectProgress?.status).toBe('COMPLETED');
    });
  });

  it('does not invalidate project cache on mount or when starting next stage over historical completion', async () => {
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => (
      Promise.resolve(stage === 'BUSINESS_RULE' ? { ...completed, stage: 'BUSINESS_RULE' as const } : idle(stage))
    ));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_PLAN', active),
      { initialProps: { active: false }, wrapper },
    );
    await waitFor(() => expect(result.current.data?.status).toBe('IDLE'));
    rerender({ active: true });
    await waitFor(() => expect(result.current.projectProgress?.stage).toBe('BUSINESS_RULE'));

    expect(invalidate).not.toHaveBeenCalled();
  });

  it('invalidates artifact queries when sibling stage completes even if current stage is already completed or hook remounts', async () => {
    let planFinished = false;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage === 'BUSINESS_RULE') return Promise.resolve({ ...completed, stage: 'BUSINESS_RULE' as const });
      if (stage === 'TEST_PLAN') {
        return Promise.resolve(planFinished
          ? { ...completed, stage: 'TEST_PLAN' as const }
          : { ...running, stage: 'TEST_PLAN' as const });
      }
      return Promise.resolve(idle(stage));
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['test-plans', 7], ['stale']);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const first = renderHook(() => useGenerationProgress(7, 'BUSINESS_RULE', false), { wrapper });
    await waitFor(() => expect(first.result.current.projectProgress?.stage).toBe('TEST_PLAN'));
    first.unmount();

    planFinished = true;
    const second = renderHook(() => useGenerationProgress(7, 'BUSINESS_RULE', false), { wrapper });
    await waitFor(() => expect(client.getQueryState(['test-plans', 7])?.isInvalidated).toBe(true));
    second.unmount();
  });

  it('does not prematurely invalidate when regenerating an already completed stage until the new run finishes', async () => {
    let phase: 'old-done' | 'running' | 'new-done' = 'old-done';
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_PLAN') return Promise.resolve(idle(stage));
      if (phase === 'old-done') return Promise.resolve({ ...completed, stage: 'TEST_PLAN' as const });
      if (phase === 'running') return Promise.resolve({ ...running, stage: 'TEST_PLAN' as const });
      return Promise.resolve({
        ...completed,
        stage: 'TEST_PLAN' as const,
        logs: [...completed.logs, { timestamp: '2026-08-14T12:05:00Z', message: 'Sinh lại hoàn tất.' }],
      });
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, rerender, unmount } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_PLAN', active),
      { initialProps: { active: false }, wrapper },
    );
    await waitFor(() => expect(result.current.data?.status).toBe('COMPLETED'));
    expect(invalidate).not.toHaveBeenCalled();

    phase = 'running';
    rerender({ active: true });
    await waitFor(() => expect(result.current.data?.status).toBe('RUNNING'));
    expect(invalidate).not.toHaveBeenCalled();

    phase = 'new-done';
    rerender({ active: false });
    await act(async () => { await result.current.refetch(); });
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
    unmount();
  });

  it('invalidates saved artifacts and report/projects caches when an active run settles into PAUSED', async () => {
    let paused = false;
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_CASE') return Promise.resolve(idle(stage));
      return Promise.resolve(paused
        ? { ...running, status: 'PAUSED' as const, busy: false, logs: [...running.logs, { timestamp: '2026-08-14T12:00:05Z', message: 'Đã tạm dừng.' }] }
        : running);
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['test-cases', 7, '.'], []);
    client.setQueryData(['report', 7, 'markdown', '.'], '# old');
    client.setQueryData(['projects'], []);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, unmount } = renderHook(() => useGenerationProgress(7, 'TEST_CASE', false), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe('RUNNING'));

    paused = true;
    await act(async () => { await result.current.refetch(); });

    await waitFor(() => expect(result.current.data?.status).toBe('PAUSED'));
    await waitFor(() => {
      expect(client.getQueryState(['test-cases', 7, '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['report', 7, 'markdown', '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['projects'])?.isInvalidated).toBe(true);
    });
    unmount();
  });

  it('ignores stale pre-resume PAUSED snapshot and still invalidates when resumed run finishes', async () => {
    const pausedSnapshot: GenerationProgress = {
      ...running,
      status: 'PAUSED',
      busy: false,
      logs: [...running.logs, { timestamp: '2026-08-14T12:00:05Z', message: 'Đã tạm dừng.' }],
    };
    let phase: 'paused' | 'done' = 'paused';
    mocks.fetchProgress.mockImplementation((_projectId: number, stage: GenerationProgressStage) => {
      if (stage !== 'TEST_CASE') return Promise.resolve(idle(stage));
      return Promise.resolve(phase === 'paused' ? pausedSnapshot : completed);
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, rerender, unmount } = renderHook(
      ({ active }) => useGenerationProgress(7, 'TEST_CASE', active),
      { initialProps: { active: false }, wrapper },
    );
    await waitFor(() => expect(result.current.data?.status).toBe('PAUSED'));
    expect(invalidate).not.toHaveBeenCalled();

    // Bấm Tiếp tục sinh: poll đầu tiên vẫn trả về bản PAUSED cũ trước khi backend kịp đổi sang RUNNING/COMPLETED
    rerender({ active: true });
    await waitFor(() => expect(result.current.data?.status).toBe('PAUSED'));
    expect(invalidate).not.toHaveBeenCalled();

    phase = 'done';
    rerender({ active: false });
    await act(async () => { await result.current.refetch(); });
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
    unmount();
  });
});
