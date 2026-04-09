import { Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { getCartItems } from "../store/storage.js";
import { loadCart, removeFromCart, updateCartQty } from "../store/actions.js";
import { isAuthenticated } from "../store/auth.js";
import { toImageUrl } from "../utils/image.js";
import PageSurface from "../components/common/PageSurface.jsx";

export default function Cart() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;

    const syncFromStore = () => {
      if (active) {
        setItems(getCartItems());
      }
    };

    const hydrateCart = async () => {
      try {
        setLoading(true);
        setErr("");

        const list = isAuthenticated() ? await loadCart() : getCartItems();
        if (!active) return;

        setItems(Array.isArray(list) ? list : []);
      } catch (error) {
        if (!active) return;

        setItems(getCartItems());
        setErr(error?.response?.data?.message || "Failed to load cart.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    hydrateCart();

    window.addEventListener("store:changed", syncFromStore);
    window.addEventListener("storage", syncFromStore);
    window.addEventListener("auth:changed", hydrateCart);

    return () => {
      active = false;
      window.removeEventListener("store:changed", syncFromStore);
      window.removeEventListener("storage", syncFromStore);
      window.removeEventListener("auth:changed", hydrateCart);
    };
  }, []);

  const runItemAction = async (id, action) => {
    setBusyId(id);
    setErr("");

    try {
      const next = await action();
      setItems(Array.isArray(next) ? next : getCartItems());
    } catch (error) {
      setErr(error?.response?.data?.message || "Failed to update cart.");
    } finally {
      setBusyId(null);
    }
  };

  const inc = (id) => {
    const current = items.find((item) => item.id === id);
    if (!current) return;

    runItemAction(id, () => updateCartQty(id, (current.qty || 1) + 1));
  };

  const dec = (id) => {
    const current = items.find((item) => item.id === id);
    if (!current) return;

    runItemAction(id, () =>
      updateCartQty(id, Math.max(1, (current.qty || 1) - 1)),
    );
  };

  const remove = (id) => {
    runItemAction(id, () => removeFromCart(id));
  };

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const price = Number(item.price || 0);
      const qty = Number(item.qty || 1);
      return sum + price * qty;
    }, 0);
  }, [items]);

  const serviceFee = subtotal > 0 ? 1.99 : 0;
  const total = subtotal + serviceFee;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <PageSurface>
          <h1 className="text-2xl font-bold">Cart</h1>
          <p className="mt-2 text-black/60">Loading cart...</p>
        </PageSurface>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <PageSurface>
          <h1 className="text-2xl font-bold">Cart</h1>
          <p className="mt-2 text-black/60">Your cart is empty.</p>
          <Link to="/catalog" className="inline-block mt-4 underline">
            Continue shopping
          </Link>
        </PageSurface>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <PageSurface>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold">Cart</h1>
            <p className="text-sm text-black/60">Review your items</p>
          </div>
          <Link to="/catalog" className="text-sm underline">
            Continue shopping
          </Link>
        </div>

        {err && (
          <div className="mt-4 rounded-xl border px-4 py-3 text-sm bg-black text-white">
            {err}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 rounded-2xl border bg-white p-4"
              >
              <Link to={`/product/${item.id}`} className="shrink-0">
                <div className="w-32 aspect-[16/9] bg-black/5 overflow-hidden rounded-xl">
                  <img
                    src={toImageUrl(item.image)}
                    alt={item.name || "Game"}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = "/images/hero-bg.jpg";
                    }}
                  />
                </div>
              </Link>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/product/${item.id}`}
                      className="font-semibold line-clamp-1 hover:underline"
                    >
                      {item.name}
                    </Link>
                    <div className="mt-1 text-xs text-black/60">
                      {item.genre || "Unknown"} | {item.platform || "PC"}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-bold">
                      ${Number(item.price || 0).toFixed(2)}
                    </div>
                    <div className="text-xs text-black/50">
                      Line: $
                      {(
                        Number(item.price || 0) * Number(item.qty || 1)
                      ).toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      className="w-9 h-9 rounded-xl border hover:bg-black hover:text-white transition"
                      onClick={() => dec(item.id)}
                      type="button"
                      disabled={busyId === item.id}
                    >
                      -
                    </button>

                    <div className="w-10 text-center font-semibold">
                      {item.qty || 1}
                    </div>

                    <button
                      className="w-9 h-9 rounded-xl border hover:bg-black hover:text-white transition"
                      onClick={() => inc(item.id)}
                      type="button"
                      disabled={busyId === item.id}
                    >
                      +
                    </button>
                  </div>

                  <button
                    className="text-sm underline text-black/60 hover:text-black"
                    onClick={() => remove(item.id)}
                    type="button"
                    disabled={busyId === item.id}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border bg-white p-5">
            <div className="font-semibold">Order summary</div>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-black/60">Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/60">Service fee</span>
              <span>${serviceFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold pt-2 border-t">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          <button
            className="mt-5 w-full px-4 py-3 rounded-xl bg-black text-white"
            onClick={() => navigate("/checkout")}
            type="button"
          >
            Checkout
          </button>
          </aside>
        </div>
      </PageSurface>
    </div>
  );
}
