// client/src/store/auth.js
import { clearCart, clearWishlist, cleanupLegacyStoreKeys } from "./storage.js";

const TOKEN_KEY = "accessToken";
const USER_KEY = "user";

function emitAuthChanged() {
  window.dispatchEvent(new Event("auth:changed"));
  // giúp Header/Wishlist/Cart refresh theo user mới
  window.dispatchEvent(new Event("store:changed"));
}

/**
 * Lưu token + user sau khi login
 */
export function setAuth(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));

  // ✅ dọn keys cũ 1 lần (an toàn)
  cleanupLegacyStoreKeys();

  emitAuthChanged();
}

// Alias tương thích code cũ
export const saveAuth = setAuth;

/**
 * Lấy user hiện tại (hoặc null)
 */
export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Đã login chưa (dựa vào token)
 */
export function isAuthenticated() {
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

// Alias tương thích code cũ
export const isLoggedIn = isAuthenticated;

/**
 * Lấy access token (cho axios interceptor)
 */
export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

// Alias tương thích code cũ
export const getToken = getAccessToken;

/**
 * Logout
 * ✅ clear cart/wishlist theo user đang đăng nhập
 */
export function logout() {
  // clear store theo user trước khi xoá user
  clearCart();
  clearWishlist();

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  emitAuthChanged();
}

/**
 * Update profile (DEMO local)
 */
export function updateProfile({ name, email }) {
  const u = getUser();
  if (!u) return { ok: false };

  const next = { ...u, name, email };
  localStorage.setItem(USER_KEY, JSON.stringify(next));
  emitAuthChanged();
  return { ok: true, user: next };
}

/**
 * Change password (DEMO local)
 */
export function changePassword({ currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    return { ok: false, message: "Missing password fields." };
  }
  return { ok: true };
}

/**
 * Admin check (RoleId=2)
 */
export function isAdmin() {
  const u = getUser();
  return !!u && Number(u.roleId) === 2;
}

export function getRoleId() {
  const u = getUser();
  return u ? Number(u.roleId) : null;
}
