import type { Service } from './service.type';

export function getRequestError(response: Service.ExceptionResponse, fallback: string) {
    return response instanceof Error ? fallback : response.error?.description || fallback;
}
