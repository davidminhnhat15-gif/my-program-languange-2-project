import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import ProductCard from "../components/product/ProductCard.jsx";
import HeroSlider from "../components/common/HeroSlider.jsx";
import { fetchHomeSlider, fetchTopDeals } from "../api/home.js";
import { toImageUrl } from "../utils/image.js";

const FALLBACK_IMG = "/images/hero-bg.jpg";
const PROMO_SLIDES = [
  {
    title: "Epic RPG worlds",
    subtitle: "Big adventures, instant delivery and curated RPG picks in one place.",
    image: "/images/TheWitcher3.jpg",
    badge: "RPG",
    meta: "RPG | Story Rich",
    to: "/catalog?genre=RPG",
    secondaryTo: "/catalog",
    sectionTitle: "Genre Spotlight",
    price: null,
    oldPrice: null,
  },
  {
    title: "Fast racing nights",
    subtitle: "Open-road racing games and arcade speed picks for your next session.",
    image: "/images/FH5.jpg",
    badge: "Racing",
    meta: "Racing | Open World",
    to: "/catalog?genre=Racing",
    secondaryTo: "/catalog",
    sectionTitle: "Weekend Picks",
    price: null,
    oldPrice: null,
  },
  {
    title: "Indie and roguelike runs",
    subtitle: "Tighter budgets, sharper gameplay loops and more replay value.",
    image: "/images/Hades.jpg",
    badge: "Indie",
    meta: "Indie | Roguelike",
    to: "/catalog?genre=Indie",
    secondaryTo: "/catalog",
    sectionTitle: "Fresh Finds",
    price: null,
    oldPrice: null,
  },
];

function summarizeText(value, fallback = "", maxLength = 108) {
  const normalized = String(value || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return fallback;
  }

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength - 1).trimEnd()}...`;
}

function dedupeSlides(slides) {
  const seen = new Set();

  return slides.filter((slide) => {
    if (!slide) {
      return false;
    }

    const key = slide.id
      ? `game-${slide.id}`
      : `promo-${slide.title}-${slide.image}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function buildSlide(game, fallbackSectionTitle = "Featured Picks") {
  const price = Number(game?.price || 0);
  const oldPrice = Number(game?.oldPrice || 0);
  const discount =
    oldPrice > price && oldPrice > 0
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;

  const meta = [game?.genre, game?.platform].filter(Boolean).join(" | ");
  const fallbackSubtitle = meta || "Instant delivery and trusted checkout.";
  const subtitle = summarizeText(
    game?.featuredSubtitle || game?.longDescription,
    fallbackSubtitle,
  );

  return {
    id: game?.id,
    title: game?.name || "Featured game",
    subtitle,
    image: toImageUrl(game?.image),
    badge: discount > 0 ? `-${discount}%` : "Hot",
    meta,
    to: game?.id ? `/product/${game.id}` : "/catalog",
    secondaryTo: "/catalog",
    sectionTitle: discount > 0 ? "Weekly Deals" : fallbackSectionTitle,
    price: price > 0 ? price : null,
    oldPrice: discount > 0 ? oldPrice : null,
  };
}

export default function Home() {
  const [sliderGames, setSliderGames] = useState([]);
  const [topDeals, setTopDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setErr("");

        const [sliderData, dealsData] = await Promise.all([
          fetchHomeSlider(),
          fetchTopDeals(8),
        ]);

        if (!alive) return;

        setSliderGames(Array.isArray(sliderData) ? sliderData : []);
        setTopDeals(Array.isArray(dealsData) ? dealsData : []);
      } catch (error) {
        if (!alive) return;
        setErr(error?.response?.data?.message || "Failed to load home data.");
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const sliderItems = useMemo(() => {
    const dealsById = new Map(topDeals.map((game) => [game.id, game]));
    const dealSlides = topDeals.map((game, index) =>
      buildSlide(game, index === 0 ? "Weekly Deals" : "Top Discounts"),
    );

    const curatedSlides = sliderGames
      .filter((game) => game?.id)
      .map((game, index) =>
        buildSlide(
          {
            ...(dealsById.get(game.id) || {}),
            ...game,
          },
          index === 0 ? "Featured Picks" : "Fresh Deals",
        ),
      );

    const apiPromoSlides = sliderGames
      .filter((game) => !game?.id)
      .map((slide, index) => ({
        title: slide?.title || "Featured game",
        subtitle: summarizeText(
          slide?.subtitle,
          "Instant delivery and trusted checkout.",
        ),
        image: toImageUrl(slide?.image),
        badge: slide?.badge || "Hot",
        meta: slide?.meta || "Curated Picks",
        to: slide?.to || "/catalog",
        secondaryTo: slide?.secondaryTo || "/catalog",
        sectionTitle: slide?.sectionTitle || "Featured Picks",
        price: null,
        oldPrice: null,
        id: slide?.id || `api-promo-${index}`,
      }));

    const mergedSlides = dedupeSlides([
      ...dealSlides,
      ...curatedSlides,
      ...apiPromoSlides,
      ...PROMO_SLIDES,
    ]).slice(0, 6);

    if (mergedSlides.length > 0) {
      return mergedSlides;
    }

    return [
      {
        title: "Top deals this week",
        subtitle: "Find discounts and instant delivery.",
        image: FALLBACK_IMG,
        badge: "Hot",
        meta: "Deals | Instant delivery",
        to: "/catalog",
        secondaryTo: "/catalog",
        sectionTitle: "Featured Picks",
        price: null,
        oldPrice: null,
      },
      {
        title: "NeonPlay picks",
        subtitle: "Browse action, indie, RPG and more in one place.",
        image: FALLBACK_IMG,
        badge: "New",
        meta: "Action | Indie | RPG",
        to: "/catalog",
        secondaryTo: "/catalog",
        sectionTitle: "Fresh Deals",
        price: null,
        oldPrice: null,
      },
      {
        title: "Play instantly",
        subtitle: "Buy cheaper and jump into your next game right away.",
        image: FALLBACK_IMG,
        badge: "Fast",
        meta: "Checkout | Instant access",
        to: "/catalog",
        secondaryTo: "/catalog",
        sectionTitle: "Weekly Deals",
        price: null,
        oldPrice: null,
      },
    ];
  }, [sliderGames, topDeals]);

  const categories = [
    "RPG",
    "Action",
    "Indie",
    "Sports",
    "Racing",
    "Adventure",
  ];

  return (
    <div>
      <section className="relative border-b border-white/10 text-white">
        <img
          src={FALLBACK_IMG}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center brightness-[1.08] contrast-[1.08] saturate-[1.18]"
        />
        <div className="absolute inset-0 bg-black/8" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,6,23,0.44)_0%,rgba(2,6,23,0.22)_40%,rgba(2,6,23,0.5)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12),transparent_38%)]" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 py-14 text-center lg:py-16">
          <div className="mx-auto max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs">
              Hot Deals | Instant delivery
            </div>

            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
              Buy games cheaper.{" "}
              <span className="text-white/70">Play instantly.</span>
            </h1>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/catalog"
                className="rounded-2xl bg-white px-6 py-3 font-semibold text-black"
              >
                Browse catalog
              </Link>
              <Link
                to="/catalog"
                className="rounded-2xl border border-white/30 px-6 py-3 text-white transition hover:bg-white/10"
              >
                View top deals
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {categories.map((category) => (
                <Link
                  key={category}
                  to={`/catalog?genre=${encodeURIComponent(category)}`}
                  className="rounded-full border border-white/10 bg-white/10 px-3 py-2 text-xs hover:bg-white/20"
                >
                  {category}
                </Link>
              ))}
            </div>

            {err && <div className="mt-5 text-sm text-red-200">{err}</div>}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[58rem] px-4 py-10">
        <HeroSlider items={sliderItems} autoMs={5200} />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
              Store highlights
            </div>
            <h2 className="mt-3 text-2xl font-bold text-white">Top deals</h2>
            <p className="mt-1 text-sm text-white/70">
              Best discounts right now
            </p>
          </div>

          <Link
            to="/catalog"
            className="inline-flex w-fit items-center rounded-full border border-white/16 bg-white/10 px-4 py-2 text-sm font-medium text-white/85 transition hover:border-white/24 hover:bg-white/16 hover:text-white"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 text-sm text-white/70">Loading games...</div>
        ) : topDeals.length === 0 ? (
          <div className="mt-6 text-sm text-white/70">No deals yet.</div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {topDeals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
