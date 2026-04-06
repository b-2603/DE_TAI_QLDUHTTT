const API_URL = import.meta.env.VITE_API_URL || "";

export function getToken() {
  return localStorage.getItem("lms_token");
}

export function getUser() {
  const raw = localStorage.getItem("lms_user");
  return raw ? JSON.parse(raw) : null;
}

export function setSession(token, user) {
  localStorage.setItem("lms_token", token);
  localStorage.setItem("lms_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("lms_token");
  localStorage.removeItem("lms_user");
}

export async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    const contentType = res.headers.get("content-type") || "";
    let message = "Lỗi không xác định";
    if (contentType.includes("application/json")) {
      const err = await res.json().catch(() => ({ message }));
      message = err.message || message;
    } else {
      const text = await res.text().catch(() => "");
      if (text.includes("Cannot GET")) {
        message = "Không kết nối được máy chủ. Vui lòng khởi động lại server";
      } else if (text) {
        message = text;
      }
    }
    throw new Error(message);
  }
  return res.json();
}
