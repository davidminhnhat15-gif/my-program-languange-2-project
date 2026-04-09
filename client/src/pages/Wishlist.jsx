import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadWishlist, removeFromWishlist } from "../store/actions.js";
import { isAuthenticated } from "../store/auth.js";
import { getWishlistItems } from "../store/storage.js";
import ProductCard from "../components/product/ProductCard.jsx";
import PageSurface from "../components/common/PageSurface.jsx";

export default function Wishlist() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const hydrateWishlist = async () => {
    setLoading(true);
    setErr("");

    try {
      const list = await loadWishlist();
      setGames(Array.isArray(list) ? list : []);
    } catch (error) {
      setErr(error?.response?.data?.message || "Failed to load wishlist.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const syncFromStore = () => {
      setGames(getWishlistItems());
      setLoading(false);
    };

    hydrateWishlist();

    window.addEventListener("store:changed", syncFromStore);
    window.addEventListener("storage", syncFromStore);
    window.addEventListener("auth:changed", hydrateWishlist);

    return () => {
      window.removeEventListener("store:changed", syncFromStore);
      window.removeEventListener("storage", syncFromStore);
      window.removeEventListener("auth:changed", hydrateWishlist);
    };
  }, []);

  const onRemove = async (gameId) => {
    setErr("");

    try {
      const next = await removeFromWishlist(gameId);
      setGames(Array.isArray(next) ? next : []);
      window.dispatchEvent(new CustomEvent("wishlist:changed"));
    } catch (error) {
      setErr(error?.response?.data?.message || "Remove failed.");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <PageSurface>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Wishlist</h1>
            <p className="text-sm text-black/60">
              {isAuthenticated()
                ? "Games you saved"
                : "Saved locally on this device"}
            </p>
          </div>
          <Link to="/catalog" className="text-sm underline">
            Back to catalog
          </Link>
        </div>

        {loading && <div className="mt-6 text-black/60">Loading...</div>}

        {err && (
          <div className="mt-6 rounded-xl border px-4 py-3 text-sm bg-black text-white">
            {err}
          </div>
        )}

        {!loading && !err && games.length === 0 && (
          <div className="mt-6 text-black/60">Wishlist is empty.</div>
        )}

        {!loading && !err && games.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {games.map((game) => (
              <div key={game.id} className="relative">
                <ProductCard product={game} mode="store" />

                <button
                  type="button"
                  onClick={() => onRemove(game.id)}
                  className="mt-2 w-full rounded-xl border px-4 py-2 transition hover:bg-black hover:text-white"
                >
                  Remove from wishlist
                </button>
              </div>
            ))}
          </div>
        )}
      </PageSurface>
    </div>
  );
}
