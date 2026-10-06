import { showAlert } from "./alert";

// Get base URL from environment variable (or fallback)
const nodeEnvApiUrl = (globalThis as any).process?.env?.REACT_APP_API_URL;

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  nodeEnvApiUrl;

export default async function request<T = any>(
  url: string,
  method: string = "GET",
  body?: any,   
  isFormData: boolean = false
): Promise<T> {
  const token = localStorage.getItem("token");

  const headers: HeadersInit = {
    "ngrok-skip-browser-warning": "true",
  };
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
    credentials: "include",
  };

  if (body) {
    config.body = isFormData ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${url}`, config);

    if (!response.ok) {
      let errorMessage = `Request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        errorMessage = response.statusText || errorMessage;
      }

      // 401 -> redirect to login (cookie or token expired)
      if (response.status === 401) {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        showAlert("error", "Your session has expired. Please log in again.");
        window.location.href = "/login_admin";
      }

      throw new Error(errorMessage);
    }

    if (response.status === 204) {
      return {} as T;
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      console.error("Request error:", error.message);
      if (!error.message.includes("401")) {
        showAlert("error", error.message || "Network error. Please try again.");
      }
      throw error;
    }
    throw new Error("An unexpected error occurred");
  }
}

