import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000",
});

export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function errorMessage(error, fallback) {
  const message = error?.response?.data?.message;
  return typeof message === "string" && message ? message : fallback;
}

export default api;
