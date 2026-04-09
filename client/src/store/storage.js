// client/src/store/storage.js
import { getUser } from "./auth.js";

function emitStoreChange() {
  window.dispatchEvent(new CustomEvent("store:changed"));
}

// suffix theo user để tách data theo tài khoản
function getUserKeySuffix() {
  const u = getUser();
  const raw = u?.id ?? u?.userId ?? u?.email ?? u?.username;
  return raw ? String(raw) : "guest";
}

function cartKey() {
  return `cart_items:${getUserKeySuffix()}`;
}

function wishlistKey() {
  return `wishlist_items:${getUserKeySuffix()}`;
}

// ---------------- CART ----------------
export function getCartItems() {
  try {
    return JSON.parse(localStorage.getItem(cartKey())) || [];
  } catch {
    return [];
  }
}

export function setCartItems(items) {
  localStorage.setItem(cartKey(), JSON.stringify(items || []));
  emitStoreChange();
}

export function clearCart() {
  localStorage.removeItem(cartKey());
  emitStoreChange();
}

// ---------------- WISHLIST ----------------
export function getWishlistItems() {
  try {
    return JSON.parse(localStorage.getItem(wishlistKey())) || [];
  } catch {
    return [];
  }
}

export function setWishlistItems(items) {
  localStorage.setItem(wishlistKey(), JSON.stringify(items || []));
  emitStoreChange();
}

export function clearWishlist() {
  localStorage.removeItem(wishlistKey());
  emitStoreChange();
}

// ---------------- LEGACY CLEANUP ----------------
export function cleanupLegacyStoreKeys() {
  // xoá key kiểu cũ không có suffix (tránh UI đọc nhầm)
  localStorage.removeItem("cart_items");
  localStorage.removeItem("wishlist_items");
}
