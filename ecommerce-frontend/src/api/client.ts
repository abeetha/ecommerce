import axios from 'axios';
import type { ApiErrorResponse } from '../types/api';

const DEFAULT_API_BASE_URL = 'http://localhost:8081/api/v1';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export interface ParsedApiError {
  status: number | null;
  code: string;
  message: string;
  fieldErrors: Record<string, string> | null;
  isNetworkError: boolean;
}

function isApiErrorBody(value: unknown): value is Partial<ApiErrorResponse> {
  return (
    typeof value === 'object' &&
    value !== null &&
    ('message' in value || 'code' in value || 'fieldErrors' in value)
  );
}

export function parseApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const response = error.response;

    if (!response) {
      return {
        status: null,
        code: 'NETWORK_ERROR',
        message:
          'Unable to reach the backend API. Confirm the Spring Boot service is running on port 8081.',
        fieldErrors: null,
        isNetworkError: true,
      };
    }

    const data: unknown = response.data;
    if (isApiErrorBody(data)) {
      return {
        status: data.status ?? response.status,
        code: data.code ?? `HTTP_${response.status}`,
        message:
          data.message ||
          error.message ||
          'The server could not complete the request.',
        fieldErrors:
          data.fieldErrors && Object.keys(data.fieldErrors).length > 0
            ? data.fieldErrors
            : null,
        isNetworkError: false,
      };
    }

    return {
      status: response.status,
      code: `HTTP_${response.status}`,
      message: error.message || `Request failed with status ${response.status}.`,
      fieldErrors: null,
      isNetworkError: false,
    };
  }

  if (error instanceof Error) {
    return {
      status: null,
      code: 'CLIENT_ERROR',
      message: error.message,
      fieldErrors: null,
      isNetworkError: false,
    };
  }

  return {
    status: null,
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred.',
    fieldErrors: null,
    isNetworkError: false,
  };
}
