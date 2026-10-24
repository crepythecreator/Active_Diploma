import axios from "axios";
import { API_URL } from "../config/env";

/**
 * Единый экземпляр axios для всех запросов к бэкенду.
 * withCredentials — JWT лежит в httpOnly-cookie и уходит с каждым запросом.
 */
export const http = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});
