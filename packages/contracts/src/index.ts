export type ApiError = { error: { code: string; message: string; details?: unknown } };
export type ApiSuccess<T> = { data: T };
