import { apiClient } from './client';
import type { DashboardMetricsResponse } from '../types/api';

export const dashboardApi = {
  async getMetrics(): Promise<DashboardMetricsResponse> {
    const { data } = await apiClient.get<DashboardMetricsResponse>('/dashboard/metrics');
    return data;
  },
};
