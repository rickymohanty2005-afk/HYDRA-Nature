import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { X, Heart, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { productService, ProductQueryParams } from '../services/productService';
import { Product } from '../types';
import { useAppDispatch, useAppSelector } from '../store';
import { addToCart } from '../store/cartSlice';
import { toggleWishlistItem } from '../store/wishlistSlice';
import { getImageUrl, isVideoUrl } from '../utils/imageUrl';

/* ------------------------------------------------------------------
   Hydra 24n Shop page, matched to the website prototype:
   [Filter ≡]  WHERE HYDRATION MEETS RADIANCE.          7 PRODUCTS
   grid of square tiles (6 per row on desktop) and a filter menu that
   slides in from the left. Search lives in the site header: send
   people to /shop?search=<term> and this page picks it up.
   Needs Tailwind 3.2+ (uses min-[…] and [@media(...)] variants).
------------------------------------------------------------------- */

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const DET = `${DETAIL} text-[12px] font-medium uppercase leading-[1.4] tracking-[0.09em] text-[#6b6b6b]`;
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';
const FALLBACK_IMAGE = '/images/placeholder.svg';

const SHOP_TEXT = {
  headline: 'Where Hydration Meets Radiance',
  filter: 'Filter',
  guaranteeTitle: 'Where Hydration Meets Radiance',
  guaranteeText:
    'Paraben-free formulas that blend botanicals from across the world with well-known skincare actives. Made for Indian skin and lifestyle.',
  guaranteeLink: 'Explore innovation',
};

const FLAGS: [string, string][] = [
  ['bestseller', 'Best sellers'],
  ['featured', 'Top picks'],
];

const SORTS: [string, string][] = [
  ['popular', 'Featured'],
  ['newest', 'Newest arrivals'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['rating', 'Top rated'],
];

const FALLBACK_SUBCATEGORIES = ['All', 'Serums', 'Moisturizers', 'Cleansers', 'Sunscreens', 'Essentials'];

/* Shared class strings */
const DSEC = 'border-t border-[#e6e6e6] py-[18px]';
const pillClass = (on: boolean) =>
  `${TECH} inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border px-3.5 text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors ${
    on
      ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white'
      : 'border-[#e6e6e6] bg-white text-[#0b0b0b] hover:border-[#0b0b0b]'
  }`;
const BTN = `${TECH} inline-flex items-center justify-center gap-2.5 rounded-[10px] border border-[#0b0b0b] text-[13px] font-semibold uppercase leading-none tracking-[0.08em] no-underline transition-colors`;
const BTN_OUTLINE = `${BTN} bg-transparent text-[#0b0b0b] hover:bg-[#0b0b0b] hover:text-white`;
const BTN_SOLID = `${BTN} bg-[#0b0b0b] text-white hover:bg-transparent hover:text-[#0b0b0b]`;
const GRID =
  'grid grid-cols-2 gap-x-[18px] gap-y-10 pb-8 pt-8 min-[561px]:grid-cols-3 min-[561px]:pt-[34px] min-[861px]:grid-cols-4 min-[861px]:gap-x-[clamp(16px,2.6vw,44px)] min-[861px]:gap-y-14 min-[1181px]:grid-cols-6';

const ThreeDotsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
    <circle cx="12" cy="5" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <circle cx="12" cy="19" r="1.75" />
  </svg>
);

/* ------------------------------ Product tile ------------------------------ */

const ProductTile: React.FC<{ product: Product }> = ({ product }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const wishlistItems = useAppSelector((state) => state.wishlist.items);
  const isInWishlist = wishlistItems.some((i) => i._id === product._id);
  const [added, setAdded] = useState(false);

  const productImages = (product.images || []).map((img) => img?.trim()).filter(Boolean).slice(0, 6);
  const stillImages = productImages.filter((img) => !isVideoUrl(img));
  const coverImage = stillImages[0] || productImages[0] || '';
  const hoverImage = stillImages[1] || '';

  const hasDiscount = product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? product.discountPercentage ||
      Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const isOutOfStock = product.stock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    dispatch(
      addToCart({
        productId: product._id,
        product,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        image: coverImage,
        size: product.size || '',
        quantity: 1,
      })
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast('Please sign in to save items to your wishlist');
      navigate('/auth');
      return;
    }
    dispatch(toggleWishlistItem(product));
  };

  const mainClass = `absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[600ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-105 ${
    isOutOfStock ? 'opacity-50 grayscale' : ''
  }`;

  return (
    <Link to={`/shop/${product.slug || product._id}`} className="group block text-inherit no-underline">
      {/* Square pale tile */}
      <div className="relative aspect-square overflow-hidden rounded-[4px] bg-[#f3f3f1]">
        {isVideoUrl(coverImage) ? (
          <video
            src={getImageUrl(coverImage)}
            muted
            loop
            autoPlay
            playsInline
            preload="metadata"
            className={mainClass}
          />
        ) : (
          <img
            src={getImageUrl(coverImage, { width: 520 }) || FALLBACK_IMAGE}
            alt={product.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              if (!img.src.endsWith(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
            }}
            className={mainClass}
          />
        )}

        {/* Second picture fades in on hover (desktop only) */}
        {hoverImage && (
          <img
            src={getImageUrl(hoverImage, { width: 520 })}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-all duration-[450ms] group-hover:scale-105 group-hover:opacity-100 [@media(hover:none)]:hidden"
          />
        )}

        {/* Discount badge, top left */}
        {discountPercent > 0 && (
          <span
            className={`${TECH} absolute left-2.5 top-2.5 z-[2] rounded-[5px] border border-[#0b0b0b] bg-white px-[7px] py-[5px] text-[11px] font-semibold leading-none text-[#0b0b0b]`}
          >
            −{discountPercent}%
          </span>
        )}

        {/* Favourite, top right */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-pressed={isInWishlist}
          aria-label={isInWishlist ? 'Remove from favourites' : 'Save to favourites'}
          className="absolute right-2 top-2 z-[3] grid h-9 w-9 place-items-center rounded-full border border-[#e6e6e6] bg-white p-0 text-[#0b0b0b]"
        >
          <Heart className={`h-[17px] w-[17px] ${isInWishlist ? 'fill-current' : ''}`} strokeWidth={1.5} />
        </button>

        {/* Add to bag: desktop hover overlay only (mobile renders an outline button below the image) */}
        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={isOutOfStock}
          className={`${TECH} absolute bottom-2 left-2 right-2 z-[2] hidden min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border-0 bg-[#0b0b0b] text-[12px] font-semibold uppercase tracking-[0.08em] text-white transition-all duration-[250ms] min-[641px]:flex ${
            isOutOfStock
              ? 'cursor-not-allowed opacity-70'
              : 'cursor-pointer [@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100'
          }`}
        >
          {added ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Added</span>
            </>
          ) : isOutOfStock ? (
            <span>Sold out</span>
          ) : (
            <span>Add to bag</span>
          )}
        </button>
      </div>

      {/* Mobile Add to bag button directly below product image */}
      <button
        type="button"
        onClick={handleQuickAdd}
        disabled={isOutOfStock}
        className={`${TECH} mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#0b0b0b] bg-white text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0b0b0b] transition-colors active:bg-[#0b0b0b] active:text-white min-[641px]:hidden ${
          isOutOfStock ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
        }`}
      >
        {added ? (
          <>
            <Check className="h-3.5 w-3.5" />
            <span>Added</span>
          </>
        ) : isOutOfStock ? (
          <span>Sold out</span>
        ) : (
          <span>Add to bag</span>
        )}
      </button>

      {/* Info: mobile = size/price then name; desktop = unchanged (name then size/price) */}
      <div className="flex flex-col">
        {/* Name */}
        <h3
          className={`${TECH} order-2 mb-0 mt-1.5 text-[13px] font-medium leading-[1.35] text-[#6b6b6b] min-[641px]:order-none min-[641px]:mb-1 min-[641px]:mt-3.5 min-[641px]:text-[15px] min-[641px]:leading-[1.3] min-[641px]:text-[#0b0b0b]`}
        >
          {product.name}
        </h3>

        {/* Size + price */}
        <div className="order-1 mt-2.5 flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-1 min-[641px]:order-none min-[641px]:mt-0">
          <span className="text-[12px] uppercase tracking-[0.05em] text-[#6b6b6b]">
            {product.size || product.category}
          </span>
          <span className={`${TECH} inline-flex items-baseline gap-2 whitespace-nowrap`}>
            {hasDiscount && (
              <s className="text-[13px] text-[#6b6b6b]">₹{product.originalPrice.toLocaleString('en-IN')}</s>
            )}
            <b className="text-[15px] font-semibold text-[#0b0b0b]">₹{product.price.toLocaleString('en-IN')}</b>
          </span>
        </div>
      </div>
    </Link>
  );
};

/* -------------------------------- Shop page -------------------------------- */

const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ name: string; count: number }[]>([]);
  const [subcategories, setSubcategories] = useState<string[]>(['All']);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const currentCategory = searchParams.get('category') || 'All Products';
  const currentSubcategory = searchParams.get('subcategory') || 'All';
  const currentSearch = searchParams.get('search') || '';
  const currentSort = searchParams.get('sort') || 'popular';
  const currentFlag = searchParams.get('flag') || 'all';
  const parsedPage = parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  /* ---- data ---- */
  useEffect(() => {
    productService
      .getCategories()
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          setCategories(cats);
        } else {
          setCategories([
            { name: 'Face Care', count: 0 },
            { name: 'Body Care', count: 0 },
            { name: 'Hair Care', count: 0 },
            { name: 'Skincare Sets', count: 0 },
            { name: 'Natural Care', count: 0 },
            { name: 'Organic Range', count: 0 },
          ]);
        }
      })
      .catch((err) => console.error('Error fetching categories:', err));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const catQuery = currentCategory !== 'All Products' ? currentCategory : undefined;
    productService
      .getSubcategories(catQuery)
      .then((subs) => {
        if (!cancelled) {
          setSubcategories(Array.isArray(subs) && subs.length > 0 ? ['All', ...subs] : FALLBACK_SUBCATEGORIES);
        }
      })
      .catch(() => {
        if (!cancelled) setSubcategories(FALLBACK_SUBCATEGORIES);
      });
    return () => {
      cancelled = true;
    };
  }, [currentCategory]);

  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params: ProductQueryParams = {
          page: currentPage,
          limit: 12,
          sort: currentSort,
        };
        if (currentCategory && currentCategory !== 'All Products') params.category = currentCategory;
        if (currentSubcategory && currentSubcategory !== 'All') params.subcategory = currentSubcategory;
        if (currentSearch) params.search = currentSearch;
        if (currentFlag === 'bestseller') params.bestseller = true;
        else if (currentFlag === 'featured') params.featured = true;
        if (inStockOnly) params.inStock = true;

        const res = await productService.getAll(params);
        if (cancelled) return;
        setProducts(res.data || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load products:', err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, [currentCategory, currentSubcategory, currentSearch, currentSort, currentFlag, currentPage, inStockOnly]);

  /* ---- filter menu: lock page scroll, Esc closes, focus moves in and back ---- */
  const closeDrawer = () => {
    setDrawerOpen(false);
    menuBtnRef.current?.focus();
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => drawerRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  /* ---- URL filters ---- */
  const updateParams = (change: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(searchParams);
    change(p);
    p.set('page', '1');
    setSearchParams(p);
  };

  const handleCategorySelect = (name: string) =>
    updateParams((p) => {
      if (name === 'All Products') p.delete('category');
      else p.set('category', name);
      p.delete('subcategory');
    });

  const handleSubcategorySelect = (name: string) =>
    updateParams((p) => {
      if (name === 'All') p.delete('subcategory');
      else p.set('subcategory', name);
    });

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
    updateParams((p) => p.set('sort', e.target.value));

  const handleFlagSelect = (flag: string) =>
    updateParams((p) => {
      if (flag === 'all' || currentFlag === flag) p.delete('flag');
      else p.set('flag', flag);
    });

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setInStockOnly(false);
  };

  const goToPage = (pageNum: number) => {
    const p = new URLSearchParams(searchParams);
    p.set('page', pageNum.toString());
    setSearchParams(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ---- derived ---- */
  const allCount = categories.reduce((sum, c) => sum + (Number(c.count) || 0), 0);
  const allCategories = [{ name: 'All Products', count: allCount || total }, ...categories];

  const activeChips: { key: string; label: string; remove: () => void }[] = [];
  if (currentSearch)
    activeChips.push({ key: 'q', label: `“${currentSearch}”`, remove: () => updateParams((p) => p.delete('search')) });
  if (currentFlag !== 'all')
    activeChips.push({
      key: 'flag',
      label: (FLAGS.find(([k]) => k === currentFlag) || ['', currentFlag])[1],
      remove: () => handleFlagSelect('all'),
    });
  if (currentSubcategory !== 'All')
    activeChips.push({ key: 'type', label: currentSubcategory, remove: () => handleSubcategorySelect('All') });
  if (currentCategory !== 'All Products')
    activeChips.push({ key: 'cat', label: currentCategory, remove: () => handleCategorySelect('All Products') });
  if (inStockOnly) activeChips.push({ key: 'stock', label: 'In stock only', remove: () => setInStockOnly(false) });

  const plural = (n: number) => `${n} ${n === 1 ? 'product' : 'products'}`;
  const countText = loading
    ? 'Loading…'
    : activeChips.length > 0 && allCount > total
      ? `${total} of ${plural(allCount)}`
      : plural(total);

  return (
    <div className={`${DETAIL} w-full bg-white pb-24 text-[#0b0b0b]`}>
      {/* 1. Header row: mobile = centered headline + lower borderless row (product count left · three-dots filter right); desktop = three-dots filter left · centered headline · count right */}
      <section
        className={`${WRAP} grid grid-cols-2 items-center gap-y-4 pt-5 min-[641px]:grid-cols-[1fr_auto_1fr] min-[641px]:gap-5 min-[641px]:pt-[30px]`}
      >
        <button
          ref={menuBtnRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls="shop-filter"
          aria-label={SHOP_TEXT.filter}
          className="order-3 inline-flex h-9 w-9 cursor-pointer items-center justify-center justify-self-end rounded-full border-0 bg-transparent p-0 text-[#0b0b0b] transition-colors hover:bg-[#f3f3f1] min-[641px]:order-none min-[641px]:h-10 min-[641px]:w-10 min-[641px]:justify-self-start"
        >
          <ThreeDotsIcon />
        </button>

        <h1
          className={`${HEAD} col-span-2 order-1 m-0 whitespace-nowrap text-center text-[clamp(13px,4.1vw,18px)] font-normal uppercase leading-[1.15] tracking-[0.02em] min-[641px]:col-span-1 min-[641px]:order-none min-[641px]:justify-self-center min-[641px]:overflow-hidden min-[641px]:text-ellipsis min-[641px]:text-center min-[641px]:text-[clamp(20px,2.4vw,34px)] min-[641px]:leading-[1.1]`}
        >
          {SHOP_TEXT.headline}
        </h1>

        <p
          className={`${DET} order-2 m-0 justify-self-start whitespace-nowrap pt-1 text-left min-[641px]:order-none min-[641px]:justify-self-end min-[641px]:pt-0 min-[641px]:text-right`}
          aria-live="polite"
        >
          {countText}
        </p>
      </section>

      {/* 2. Active filters */}
      {activeChips.length > 0 && (
        <div className={`${WRAP} flex flex-wrap items-center gap-2 pt-[18px]`}>
          {activeChips.map((c) => (
            <span
              key={c.key}
              className={`${TECH} inline-flex items-center gap-0.5 rounded-full border border-[#e6e6e6] py-0.5 pl-3.5 pr-0.5 text-[13px] font-medium`}
            >
              {c.label}
              <button
                type="button"
                onClick={c.remove}
                aria-label={`Remove ${c.label}`}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[#6b6b6b] hover:bg-[#f3f3f1] hover:text-[#0b0b0b]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="min-h-[36px] cursor-pointer border-0 bg-transparent text-[13px] underline underline-offset-4"
          >
            Clear all
          </button>
        </div>
      )}

      {/* 3. Product grid: 6 per row on desktop */}
      <section className={WRAP}>
        {loading ? (
          <div className={GRID}>
            {[...Array(12)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square rounded-[4px] bg-[#f3f3f1]" />
                <div className="mt-3.5 h-4 w-3/4 rounded-full bg-[#f3f3f1]" />
                <div className="mt-2.5 flex justify-between">
                  <div className="h-3 w-1/4 rounded-full bg-[#f3f3f1]" />
                  <div className="h-4 w-1/3 rounded-full bg-[#f3f3f1]" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <>
            <div className={GRID}>
              {products.map((product) => (
                <ProductTile key={product._id} product={product} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-2 border-t border-[#e6e6e6] pt-8">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-[10px] border border-[#e6e6e6] bg-white text-[#0b0b0b] transition-colors hover:border-[#0b0b0b] disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {[...Array(totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  const isCurrent = currentPage === pageNum;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => goToPage(pageNum)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`${TECH} grid h-11 w-11 cursor-pointer place-items-center rounded-[10px] border text-[14px] font-semibold tabular-nums transition-colors ${
                        isCurrent
                          ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white'
                          : 'border-[#e6e6e6] bg-white text-[#6b6b6b] hover:border-[#0b0b0b] hover:text-[#0b0b0b]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  aria-label="Next page"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-[10px] border border-[#e6e6e6] bg-white text-[#0b0b0b] transition-colors hover:border-[#0b0b0b] disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="mb-10 mt-9 rounded-[10px] border border-[#e6e6e6] px-6 py-14 text-center">
            <h2 className={`${HEAD} m-0 mb-2 text-[26px] font-normal uppercase`}>No products found</h2>
            <p className="m-0 text-[#6b6b6b]">Try another filter, or clear them all.</p>
            <button type="button" onClick={clearAllFilters} className={`${BTN_SOLID} mt-6 min-h-[52px] cursor-pointer px-6`}>
              Clear all filters
            </button>
          </div>
        )}
      </section>

      {/* 4. Filter menu (slides in from the left) */}
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className={`fixed inset-0 z-[84] bg-black/[0.28] transition-opacity duration-300 ${
          drawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <div
        id="shop-filter"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Filter products"
        aria-hidden={!drawerOpen}
        tabIndex={-1}
        className={`fixed bottom-0 left-0 top-0 z-[85] w-[min(410px,92vw)] overflow-y-auto border-r border-[#e6e6e6] bg-white px-6 pb-10 pt-[22px] shadow-[20px_0_60px_rgba(0,0,0,0.08)] outline-none transition-[transform,visibility] duration-[420ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
          drawerOpen ? 'visible translate-x-0' : 'invisible -translate-x-[102%]'
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className={`${HEAD} m-0 text-[24px] font-normal uppercase leading-none`}>{SHOP_TEXT.filter}</h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close"
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-[#e6e6e6] bg-transparent text-[#0b0b0b]"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Quick picks */}
        <div className={DSEC}>
          <span className={`${DET} mb-3 block`}>Quick picks</span>
          <div className="flex flex-wrap gap-2">
            {FLAGS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleFlagSelect(key)}
                aria-pressed={currentFlag === key}
                className={`${pillClass(currentFlag === key)} cursor-pointer`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Type */}
        {subcategories.length > 1 && (
          <div className={DSEC}>
            <span className={`${DET} mb-3 block`}>Type</span>
            <div className="flex flex-wrap gap-2">
              {subcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleSubcategorySelect(sub)}
                  aria-pressed={currentSubcategory === sub}
                  className={`${pillClass(currentSubcategory === sub)} cursor-pointer`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sort */}
        <div className={DSEC}>
          <label htmlFor="shop-sort" className={`${DET} mb-3 block`}>
            Sort
          </label>
          <select
            id="shop-sort"
            value={currentSort}
            onChange={handleSortChange}
            className={`${DETAIL} w-full cursor-pointer rounded-[6px] border border-[#e6e6e6] bg-white px-3.5 py-3 text-[16px] text-[#0b0b0b] focus:border-[#0b0b0b] focus:outline-none`}
          >
            {SORTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Categories */}
        <div className={DSEC}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className={`${HEAD} m-0 text-[20px] font-normal uppercase leading-none`}>Categories</h2>
            <span className={DET}>{allCount || total} available</span>
          </div>
          <ul className="m-0 list-none border-t border-[#0b0b0b] p-0">
            {allCategories.map((cat) => {
              const isSelected = currentCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <li key={cat.name} className="border-b border-[#e6e6e6]">
                  <button
                    type="button"
                    onClick={() => handleCategorySelect(cat.name)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`${TECH} flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent p-0 text-left text-[15px] ${
                      isSelected ? 'font-semibold text-[#0b0b0b]' : 'font-medium text-[#6b6b6b]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`h-[5px] w-[5px] flex-none bg-[#0b0b0b] ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                      />
                      {cat.name}
                    </span>
                    <small className={`${TECH} text-[13px] font-medium tabular-nums text-[#6b6b6b]`}>{cat.count}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* In stock only */}
        <div className={DSEC}>
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span>
              <b className={`${TECH} block text-[15px] font-semibold`}>In stock only</b>
              <small className="block text-[13px] text-[#6b6b6b]">Hide sold-out products</small>
            </span>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                if (currentPage !== 1) {
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.delete('page');
                  setSearchParams(nextParams);
                }
              }}
              className="peer sr-only"
            />
            <i
              aria-hidden="true"
              className="relative h-6 w-11 flex-none rounded-full bg-[#e6e6e6] transition-colors duration-200 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.2)] after:transition-transform after:duration-200 after:content-[''] peer-checked:bg-[#0b0b0b] peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0b0b0b]"
            />
          </label>
        </div>

        {/* Brand box with the Innovation link */}
        <div className="mt-1.5 rounded-[10px] border border-[#0b0b0b] p-5">
          <h4 className={`${HEAD} m-0 mb-2.5 text-[18px] font-normal uppercase leading-[1.15]`}>
            {SHOP_TEXT.guaranteeTitle}
          </h4>
          <p className="m-0 mb-3.5 text-[14px] text-[#6b6b6b]">{SHOP_TEXT.guaranteeText}</p>
          <Link
            to="/innovation"
            onClick={() => setDrawerOpen(false)}
            className={`${TECH} border-b border-[#0b0b0b] pb-0.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0b0b0b] no-underline`}
          >
            {SHOP_TEXT.guaranteeLink} →
          </Link>
        </div>

        {/* Footer buttons */}
        <div className="mt-5 flex gap-2.5">
          <button type="button" onClick={clearAllFilters} className={`${BTN_OUTLINE} min-h-[48px] flex-1 cursor-pointer px-3`}>
            Clear all
          </button>
          <button type="button" onClick={closeDrawer} className={`${BTN_SOLID} min-h-[48px] flex-1 cursor-pointer px-3`}>
            {loading ? 'Show products' : `Show ${plural(total)}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShopPage;