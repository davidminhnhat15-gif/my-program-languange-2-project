import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaQrcode } from "react-icons/fa";
import { SiApplepay, SiPaypal, SiRevolut } from "react-icons/si";
import { getCartItems } from "../store/storage.js";
import { isAuthenticated } from "../store/auth.js";
import { addToLibrary } from "../api/library.js";
import { clearCartAll, loadCart } from "../store/actions.js";
import { toImageUrl } from "../utils/image.js";
import PageSurface from "../components/common/PageSurface.jsx";

const METHODS = [
  { id: "applepay", label: "Apple Pay", fee: 0 },
  { id: "revolut", label: "Revolut Pay", fee: 0 },
  { id: "card", label: "Card payment", fee: 0 },
  { id: "paypal", label: "PayPal", fee: 0.2 },
  { id: "qrcode", label: "QR Code", fee: 0 },
  { id: "blik", label: "BLIK", fee: 0.84 },
];

function PaymentLogo({ id, selected }) {
  const shell =
    "shrink-0 w-20 h-12 rounded-2xl border flex items-center justify-center";

  if (id === "applepay") {
    return (
      <div className={`${shell} bg-black text-white border-black`}>
        <SiApplepay className="text-[32px]" />
      </div>
    );
  }

  if (id === "revolut") {
    return (
      <div
        className={`${shell} bg-white text-black ${
          selected ? "border-black shadow-sm" : "border-black/10"
        }`}
      >
        <SiRevolut className="text-[30px]" />
      </div>
    );
  }

  if (id === "card") {
    return (
      <div className={`${shell} border-slate-950 bg-slate-950`}>
        <div className="relative w-14 h-8 rounded-lg overflow-hidden border border-white/20 bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-700">
          <div className="absolute left-2 top-2 h-1.5 w-7 rounded-full bg-white/80" />
          <div className="absolute left-2 top-4 h-1 w-4 rounded-full bg-white/55" />
          <div className="absolute right-2 bottom-2 flex items-center">
            <span className="h-3 w-3 rounded-full bg-amber-300/95" />
            <span className="-ml-1.5 h-3 w-3 rounded-full bg-orange-500/95" />
          </div>
        </div>
      </div>
    );
  }

  if (id === "paypal") {
    return (
      <div
        className={`${shell} ${
          selected
            ? "border-[#003087] bg-[#003087] text-white"
            : "border-[#003087]/20 bg-white text-[#003087]"
        }`}
      >
        <SiPaypal className="text-[28px]" />
      </div>
    );
  }

  if (id === "qrcode") {
    return (
      <div
        className={`${shell} ${
          selected
            ? "border-neutral-950 bg-neutral-950 text-white"
            : "border-black/10 bg-white text-black"
        }`}
      >
        <FaQrcode className="text-[25px]" />
      </div>
    );
  }

  return (
    <div className={`${shell} border-black bg-white`}>
      <div className="inline-flex items-center gap-1 rounded-lg bg-black px-2.5 py-1.5">
        <span className="h-2 w-2 rounded-full bg-rose-500" />
        <span className="text-[11px] font-black tracking-[0.22em] text-white">
          BLIK
        </span>
      </div>
    </div>
  );
}

function onlyDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

function formatCardNumber(value) {
  const digits = onlyDigits(value).slice(0, 19);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value) {
  const digits = onlyDigits(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isValidExpiry(mmYY) {
  if (!/^\d{2}\/\d{2}$/.test(mmYY)) return false;

  const mm = Number(mmYY.slice(0, 2));
  const yy = Number(mmYY.slice(3, 5));

  if (mm < 1 || mm > 12) return false;

  const now = new Date();
  const curYY = Number(String(now.getFullYear()).slice(2));
  const curMM = now.getMonth() + 1;

  if (yy < curYY) return false;
  if (yy === curYY && mm < curMM) return false;
  return true;
}

export default function Checkout() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [method, setMethod] = useState("card");
  const [form, setForm] = useState({
    email: "",
    name: "",
    country: "Poland",
    city: "Warsaw",
    address: "",
    zip: "",
  });
  const [card, setCard] = useState({
    number: "",
    holder: "",
    expiry: "",
    cvv: "",
  });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    const syncFromStore = () => {
      if (active) {
        setItems(getCartItems());
      }
    };

    const hydrateCheckout = async () => {
      if (!isAuthenticated()) {
        navigate("/login");
        return;
      }

      try {
        setLoading(true);
        setErr("");

        const list = await loadCart();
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

    hydrateCheckout();

    window.addEventListener("store:changed", syncFromStore);
    window.addEventListener("storage", syncFromStore);

    return () => {
      active = false;
      window.removeEventListener("store:changed", syncFromStore);
      window.removeEventListener("storage", syncFromStore);
    };
  }, [navigate]);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1),
        0,
      ),
    [items],
  );

  const serviceFee = subtotal > 0 ? 1.99 : 0;

  const methodFee = useMemo(() => {
    const selected = METHODS.find((item) => item.id === method);
    return selected ? selected.fee : 0;
  }, [method]);

  const total = subtotal + serviceFee + methodFee;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <PageSurface>
          <h1 className="text-2xl font-bold">Checkout</h1>
          <p className="mt-3 text-black/60">Loading checkout...</p>
        </PageSurface>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <PageSurface>
          <h1 className="text-2xl font-bold">Checkout</h1>
          <p className="mt-3 text-black/60">Your cart is empty.</p>
          <Link to="/catalog" className="underline">
            Back to catalog
          </Link>
        </PageSurface>
      </div>
    );
  }

  const validateCard = () => {
    const number = onlyDigits(card.number);
    if (number.length < 13 || number.length > 19) {
      return "Card number is invalid.";
    }

    if (!card.holder.trim()) {
      return "Card holder name is required.";
    }

    if (!isValidExpiry(card.expiry)) {
      return "Expiry is invalid (MM/YY).";
    }

    const cvv = onlyDigits(card.cvv);
    if (cvv.length < 3 || cvv.length > 4) {
      return "CVV is invalid.";
    }

    return "";
  };

  const onPay = async (e) => {
    e.preventDefault();
    setErr("");

    if (!form.email || !form.name || !form.address || !form.zip) {
      setErr("Please fill in contact and address information.");
      return;
    }

    if (method === "card") {
      const cardErr = validateCard();
      if (cardErr) {
        setErr(cardErr);
        return;
      }
    }

    try {
      setSubmitting(true);

      const gameIds = [
        ...new Set(
          items
            .map((item) => Number(item.id))
            .filter((itemId) => Number.isFinite(itemId)),
        ),
      ];

      await addToLibrary(gameIds);
      await clearCartAll();
      navigate("/thank-you");
    } catch (error) {
      setErr(error?.response?.data?.message || "Failed to save library.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <PageSurface>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold">Checkout</h1>
            <p className="text-sm text-black/60">Enter your details</p>
          </div>
          <Link to="/cart" className="text-sm underline">
            Back to cart
          </Link>
        </div>

        {err && (
          <div className="mt-4 rounded-xl border px-4 py-3 text-sm bg-black text-white">
            {err}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <form onSubmit={onPay} className="rounded-2xl border bg-white p-5">
          <div className="font-semibold">Contact & Address</div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-sm text-black/70">Email</label>
              <input
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                placeholder="you@email.com"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-sm text-black/70">Full name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="text-sm text-black/70">Country</label>
              <input
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
              />
            </div>

            <div>
              <label className="text-sm text-black/70">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-sm text-black/70">Address</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                placeholder="Street, building..."
              />
            </div>

            <div>
              <label className="text-sm text-black/70">ZIP</label>
              <input
                required
                value={form.zip}
                onChange={(e) => setForm({ ...form, zip: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                placeholder="00-000"
              />
            </div>
          </div>

          <div className="mt-8">
            <div className="font-semibold">Payment methods</div>

            <div className="mt-4 space-y-3">
              {METHODS.map((item) => {
                const selected = item.id === method;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethod(item.id)}
                    className={`w-full text-left rounded-2xl border p-4 flex items-center gap-4 transition ${
                      selected
                        ? "border-orange-500 ring-1 ring-orange-500"
                        : "border-black/10 hover:border-black/20"
                    }`}
                  >
                    <PaymentLogo id={item.id} selected={selected} />

                    <div className="flex-1">
                      <div className="font-semibold">{item.label}</div>
                      {item.fee > 0 && (
                        <div className="text-xs text-black/60">
                          +{item.fee.toFixed(2)} EUR
                        </div>
                      )}
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        selected ? "border-orange-500" : "border-black/30"
                      }`}
                    >
                      {selected && (
                        <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {method === "card" && (
              <div className="mt-4 rounded-2xl border p-4 bg-black/5">
                <div className="font-semibold">Card details</div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-sm text-black/70">Card number</label>
                    <input
                      value={card.number}
                      onChange={(e) =>
                        setCard({
                          ...card,
                          number: formatCardNumber(e.target.value),
                        })
                      }
                      className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                      placeholder="1234 5678 9012 3456"
                      inputMode="numeric"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-sm text-black/70">Card holder</label>
                    <input
                      value={card.holder}
                      onChange={(e) =>
                        setCard({ ...card, holder: e.target.value })
                      }
                      className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                      placeholder="NAME SURNAME"
                    />
                  </div>

                  <div>
                    <label className="text-sm text-black/70">
                      Expiry (MM/YY)
                    </label>
                    <input
                      value={card.expiry}
                      onChange={(e) =>
                        setCard({
                          ...card,
                          expiry: formatExpiry(e.target.value),
                        })
                      }
                      className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                      placeholder="MM/YY"
                      inputMode="numeric"
                    />
                  </div>

                  <div>
                    <label className="text-sm text-black/70">CVV</label>
                    <input
                      value={card.cvv}
                      onChange={(e) =>
                        setCard({
                          ...card,
                          cvv: onlyDigits(e.target.value).slice(0, 4),
                        })
                      }
                      className="mt-2 w-full px-3 py-2 rounded-xl border outline-none"
                      placeholder="123"
                      inputMode="numeric"
                    />
                  </div>
                </div>

                <div className="mt-3 text-xs text-black/60">
                  Demo only: payment is not processed.
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-8 w-full px-4 py-3 rounded-xl bg-black text-white hover:opacity-90 transition"
          >
            {submitting ? "Processing..." : "Place order (demo)"}
          </button>

          <p className="mt-3 text-xs text-black/60">
            Demo checkout: purchased games are saved to UserLibrary.
          </p>
          </form>

          <aside className="rounded-2xl border bg-white p-5 h-fit">
          <div className="font-semibold">Order summary</div>

          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <img
                  src={toImageUrl(item.image)}
                  alt={item.name}
                  className="w-12 h-12 rounded-xl object-cover border"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = "/images/hero-bg.jpg";
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium line-clamp-1">
                    {item.name}
                  </div>
                  <div className="text-xs text-black/60">
                    Qty: {item.qty || 1}
                  </div>
                </div>
                <div className="text-sm font-semibold">
                  ${(Number(item.price || 0) * Number(item.qty || 1)).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-black/70">Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-black/70">Service fee</span>
              <span>${serviceFee.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-black/70">Payment fee</span>
              <span>${methodFee.toFixed(2)}</span>
            </div>

            <div className="flex justify-between font-bold pt-2">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>
          </aside>
        </div>
      </PageSurface>
    </div>
  );
}
