import { createElement, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  FaBars,
  FaHeadset,
  FaHeart,
  FaSearch,
  FaShoppingCart,
  FaTimes,
  FaUserCircle,
} from "react-icons/fa";
import { getUser, isAdmin, logout } from "../../store/auth.js";
import { getCartItems, getWishlistItems } from "../../store/storage.js";

function CountBadge({ value }) {
  if (!value || value <= 0) return null;

  return (
    <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[#ff6a1a] px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white shadow-[0_10px_18px_-10px_rgba(255,106,26,0.95)]">
      {value}
    </span>
  );
}

function IconActionLink({ to, label, icon, value = 0 }) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        `relative flex h-11 w-11 items-center justify-center rounded-full border transition ${
          isActive
            ? "border-[#ff6a1a] bg-[#ff6a1a] text-white"
            : "border-white/10 bg-white/[0.06] text-white/82 hover:border-white/20 hover:bg-white/[0.12] hover:text-white"
        }`
      }
    >
      {createElement(icon, { className: "text-[18px]" })}
      <CountBadge value={value} />
    </NavLink>
  );
}

function TextActionLink({ to, label }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-full border px-4 py-2 text-sm font-medium transition ${
          isActive
            ? "border-[#ff6a1a] bg-[#ff6a1a] text-white"
            : "border-white/10 bg-white/[0.05] text-white/78 hover:border-white/20 hover:bg-white/[0.1] hover:text-white"
        }`
      }
    >
      {label}
    </NavLink>
  );
}

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const [q, setQ] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [wishCount, setWishCount] = useState(0);
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const goHomeAnchor = (anchorId) => {
    setMenuOpen(false);

    if (location.pathname !== "/") {
      navigate("/#about");
      setTimeout(() => {
        document
          .getElementById(anchorId)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return;
    }

    document
      .getElementById(anchorId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const goAbout = () => goHomeAnchor("about");

  useEffect(() => {
    const updateCounts = () => {
      const cartItems = getCartItems();
      const wishlistItems = getWishlistItems();

      setCartCount(cartItems.reduce((sum, item) => sum + (item.qty || 1), 0));
      setWishCount(wishlistItems.length);
    };

    updateCounts();

    window.addEventListener("store:changed", updateCounts);
    window.addEventListener("storage", updateCounts);
    window.addEventListener("wishlist:changed", updateCounts);
    window.addEventListener("cart:changed", updateCounts);
    window.addEventListener("auth:changed", updateCounts);

    return () => {
      window.removeEventListener("store:changed", updateCounts);
      window.removeEventListener("storage", updateCounts);
      window.removeEventListener("wishlist:changed", updateCounts);
      window.removeEventListener("cart:changed", updateCounts);
      window.removeEventListener("auth:changed", updateCounts);
    };
  }, []);

  useEffect(() => {
    const updateAuth = () => setUser(getUser());

    updateAuth();
    window.addEventListener("auth:changed", updateAuth);

    return () => window.removeEventListener("auth:changed", updateAuth);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQ(location.pathname === "/catalog" ? params.get("q") || "" : "");
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  const goCatalog = (keyword = q) => {
    const params = new URLSearchParams();
    const normalizedKeyword = keyword.trim();

    if (normalizedKeyword) {
      params.set("q", normalizedKeyword);
    }

    navigate(`/catalog${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    goCatalog(q);
  };

  const quickLinks = [
    { label: "Trending", onClick: () => navigate("/catalog") },
    { label: "Top Deals", onClick: () => navigate("/catalog") },
    {
      label: "Library",
      onClick: () => navigate(user ? "/library" : "/login"),
    },
    { label: "Blog", onClick: goAbout },
    { label: "Support 24/7", onClick: goAbout, icon: FaHeadset },
  ];

  const mobileLinkClass =
    "rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-sm font-medium text-white/82 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white";

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#23262b]/96 text-white shadow-[0_16px_42px_-30px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
      <div className="mx-auto max-w-7xl px-3 sm:px-4">
        <div className="hidden lg:flex h-10 items-center justify-between gap-6 border-b border-white/6 text-sm">
          <div className="flex flex-1 items-center justify-center gap-6 text-white/58">
            {quickLinks.map((item) => {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="flex items-center gap-2 transition hover:text-white"
                >
                  {item.icon
                    ? createElement(item.icon, {
                        className: "text-xs text-[#ff6a1a]",
                      })
                    : null}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-white/48">
            {isAdmin() ? (
              <Link
                to="/admin"
                className="rounded-full border border-[#ff6a1a]/30 bg-[#ff6a1a]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#ffb489] transition hover:bg-[#ff6a1a]/18"
              >
                Admin Console
              </Link>
            ) : (
              <span className="text-[11px] uppercase tracking-[0.22em]">
                Instant delivery
              </span>
            )}
          </div>
        </div>

        <div className="py-3 lg:py-4">
          <div className="flex items-center gap-3 lg:gap-5">
            <Link to="/" className="shrink-0">
              <img
                src="/images/logo-neonplay.png"
                alt="NeonPlay"
                className="h-14 w-auto sm:h-16 lg:h-[4.6rem]"
              />
            </Link>

            <form onSubmit={onSubmit} className="hidden lg:flex flex-1">
              <div className="flex w-full items-center rounded-full border border-white/10 bg-[linear-gradient(180deg,rgba(74,76,82,0.92),rgba(43,45,49,0.98))] pl-2 pr-2 shadow-[0_22px_55px_-28px_rgba(0,0,0,0.95)]">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search games, genres, publishers..."
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-white/42"
                />

                <button
                  type="submit"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#ff6a1a] text-white shadow-[0_18px_34px_-18px_rgba(255,106,26,0.95)] transition hover:scale-[1.03] hover:bg-[#ff7d33]"
                  aria-label="Search"
                >
                  <FaSearch className="text-base" />
                </button>
              </div>
            </form>

            <div className="ml-auto hidden lg:flex items-center gap-2">
              <IconActionLink
                to="/wishlist"
                label="Wishlist"
                icon={FaHeart}
                value={wishCount}
              />
              <IconActionLink
                to="/cart"
                label="Cart"
                icon={FaShoppingCart}
                value={cartCount}
              />

              {user ? (
                <>
                  <IconActionLink
                    to="/account"
                    label="Account"
                    icon={FaUserCircle}
                  />

                  {isAdmin() && <TextActionLink to="/admin" label="Admin" />}

                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate("/");
                    }}
                    className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-white/78 transition hover:border-white/20 hover:bg-white/[0.1] hover:text-white"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <TextActionLink to="/login" label="Login" />
              )}
            </div>

            <div className="ml-auto flex items-center gap-2 lg:hidden">
              <IconActionLink
                to="/wishlist"
                label="Wishlist"
                icon={FaHeart}
                value={wishCount}
              />
              <IconActionLink
                to="/cart"
                label="Cart"
                icon={FaShoppingCart}
                value={cartCount}
              />

              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/85 transition hover:border-white/20 hover:bg-white/[0.12] hover:text-white"
                aria-label="Toggle menu"
                title="Menu"
              >
                {menuOpen ? (
                  <FaTimes className="text-lg" />
                ) : (
                  <FaBars className="text-lg" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-3 space-y-3 lg:hidden">
            <form onSubmit={onSubmit}>
              <div className="flex items-center rounded-full border border-white/10 bg-[#34373d] px-2 py-2">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search games..."
                  className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/40"
                />
                <button
                  type="submit"
                  className="grid h-10 w-10 place-items-center rounded-full bg-[#ff6a1a] text-white"
                  aria-label="Search"
                >
                  <FaSearch className="text-sm" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden pb-4">
            <div className="rounded-[26px] border border-white/10 bg-[#23262b]/98 p-3 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.95)]">
              <div className="grid grid-cols-1 gap-2">
                <NavLink
                  to="/catalog"
                  className={mobileLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Store
                </NavLink>

                <button
                  type="button"
                  onClick={() => navigate(user ? "/library" : "/login")}
                  className={mobileLinkClass}
                >
                  Library
                </button>

                <button
                  type="button"
                  onClick={goAbout}
                  className={mobileLinkClass}
                >
                  About
                </button>

                {user ? (
                  <>
                    <NavLink
                      to="/account"
                      className={mobileLinkClass}
                      onClick={() => setMenuOpen(false)}
                    >
                      Account
                    </NavLink>

                    {isAdmin() && (
                      <NavLink
                        to="/admin"
                        className={mobileLinkClass}
                        onClick={() => setMenuOpen(false)}
                      >
                        Admin
                      </NavLink>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMenuOpen(false);
                        navigate("/");
                      }}
                      className={mobileLinkClass}
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <NavLink
                    to="/login"
                    className={mobileLinkClass}
                    onClick={() => setMenuOpen(false)}
                  >
                    Login
                  </NavLink>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
