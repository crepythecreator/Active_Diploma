import type { BaseQueryFn } from "@reduxjs/toolkit/query/react";
import { isAxiosError, type AxiosRequestConfig } from "axios";
import { http } from "./http";

/** Аргументы запроса в эндпоинтах: строка-URL или конфиг в терминах axios */
export type HttpRequest =
  | string
  | {
      url: string;
      method?: AxiosRequestConfig["method"];
      /** Тело запроса */
      data?: unknown;
      /** Query-параметры (?q=...) */
      params?: Record<string, unknown>;
      headers?: AxiosRequestConfig["headers"];
    };

/** Ошибка в RTK Query: HTTP-статус (или "NETWORK_ERROR" / "TIMEOUT") и тело ответа сервера */
export interface HttpError {
  status: number | "NETWORK_ERROR" | "TIMEOUT";
  data: unknown;
  message: string;
}

/** baseQuery для RTK Query на axios: RTK Query отвечает за кэш, axios — за транспорт */
export const axiosBaseQuery: BaseQueryFn<HttpRequest, unknown, HttpError> = async (request, { signal }) => {
  const config = typeof request === "string" ? { url: request } : request;
  try {
    const response = await http.request({ ...config, signal });
    return { data: response.data };
  } catch (error) {
    if (!isAxiosError(error)) throw error;
    return {
      error: {
        status: error.response?.status ?? (error.code === "ECONNABORTED" ? "TIMEOUT" : "NETWORK_ERROR"),
        data: error.response?.data,
        message: error.message,
      },
    };
  }
};
