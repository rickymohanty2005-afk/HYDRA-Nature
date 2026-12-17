import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X,
  Camera,
  Check,
} from 'lucide-react';
import { productService } from '../services/productService';
import { reviewService } from '../services/reviewService';
import { useAppDispatch, useAppSelector } from '../store';
import { addToCart, toggleCartDrawer } from '../store/cartSlice';
import { toggleWishlistItem } from '../store/wishlistSlice';
import { KeyActive, Product, Review } from '../types';
import { getImageUrl, isVideoUrl } from '../utils/imageUrl';

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';

/* Dial ring (same design as the Innovation page): two circles + 60 ticks */
const DIAL_TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i * 6 * Math.PI) / 180;
  const l = (i * 6) % 30 === 0 ? 1.12 : 1.07;
  return {
    x1: (Math.cos(a) * 1.03).toFixed(3),
    y1: (Math.sin(a) * 1.03).toFixed(3),
    x2: (Math.cos(a) * l).toFixed(3),
    y2: (Math.sin(a) * l).toFixed(3),
  };
});

const ActiveOrbImage: React.FC<{ image?: string; alt: string }> = ({ image, alt }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  const src = !failed ? getImageUrl(image) : '';
  if (!src) return null;
  return (
    <div className="relative mx-auto aspect-square w-[min(190px,78%)]">
      <div className="absolute inset-0 overflow-hidden rounded-full bg-white">
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full select-none object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
        />
      </div>
      <svg
        viewBox="-1.2 -1.2 2.4 2.4"
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9%] -top-[9%] h-[118%] w-[118%] animate-[spin_120s_linear_infinite] overflow-visible text-[#0b0b0b] motion-reduce:animate-none"
      >
        <circle r="1.02" fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <circle r="1.16" fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.35} />
        {DIAL_TICKS.map((t, i) => (
          <line key={i} {...t} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </div>
  );
};

const StarRow: React.FC<{ value: number; small?: boolean }> = ({ value, small = false }) => {
  const rounded = Math.round(value);
  return (
    <div
      className="flex gap-[5px]"
      role="img"
      aria-label={`Rated ${Number(value || 0).toFixed(1)} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={small ? 'h-3.5 w-3.5' : 'h-[22px] w-[22px]'}
          fill={n <= rounded ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" />
        </svg>
      ))}
    </div>
  );
};

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const wishlistItems = useAppSelector((state) => state.wishlist.items);

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImage, setActiveImage] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [galHovered, setGalHovered] = useState<boolean>(false);
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [selectedReviewPhoto, setSelectedReviewPhoto] = useState<{
    src: string;
    title: string;
    desc: string;
  } | null>(null);

  // Product image zoom & lightbox state
  const [isHoverZoom, setIsHoverZoom] = useState(false);
  const [hoverOrigin, setHoverOrigin] = useState({ x: 50, y: 50 });
  const [isZoomLightboxOpen, setIsZoomLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [lightboxPan, setLightboxPan] = useState({ x: 0, y: 0 });
  const [isDraggingLightbox, setIsDraggingLightbox] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const didDragRef = useRef(false);
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  const isInWishlist = product ? wishlistItems.some((i) => i._id === product._id) : false;
  const productImages = (product?.images || []).map((img) => img?.trim()).filter(Boolean).slice(0, 6);
  const activeIndex = Math.max(0, productImages.indexOf(activeImage));
  const primaryImage = productImages[activeIndex] || '';

  const resetLightboxTransform = () => {
    setLightboxZoom(1);
    setLightboxPan({ x: 0, y: 0 });
    setIsDraggingLightbox(false);
  };

  const selectProductImage = (img: string) => {
    setActiveImage(img);
    setIsHoverZoom(false);
    resetLightboxTransform();
  };

  const goPrevImage = () => {
    if (productImages.length <= 1) return;
    selectProductImage(productImages[(activeIndex - 1 + productImages.length) % productImages.length]);
  };

  const goNextImage = () => {
    if (productImages.length <= 1) return;
    selectProductImage(productImages[(activeIndex + 1) % productImages.length]);
  };

  // Prototype auto-play gallery every 4.5s when not hovered and not in lightbox
  useEffect(() => {
    if (!autoPlay || galHovered || isZoomLightboxOpen || productImages.length < 2) return;
    const timer = setInterval(() => {
      setActiveImage((curr) => {
        const idx = Math.max(0, productImages.indexOf(curr));
        return productImages[(idx + 1) % productImages.length];
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [autoPlay, galHovered, isZoomLightboxOpen, product?._id, productImages.length]);

  const handleOpenZoomLightbox = () => {
    if (!primaryImage || isVideoUrl(primaryImage)) return;
    setIsHoverZoom(false);
    resetLightboxTransform();
    setIsZoomLightboxOpen(true);
  };

  const handleCloseZoomLightbox = () => {
    setIsZoomLightboxOpen(false);
    resetLightboxTransform();
  };

  const handleZoomIn = () => {
    setLightboxZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))));
  };

  const handleZoomOut = () => {
    setLightboxZoom((z) => {
      const next = Math.max(1, Number((z - 0.5).toFixed(2)));
      if (next <= 1) setLightboxPan({ x: 0, y: 0 });
      return next;
    });
  };

  useEffect(() => {
    if (!isZoomLightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseZoomLightbox();
      else if (e.key === 'ArrowLeft') goPrevImage();
      else if (e.key === 'ArrowRight') goNextImage();
      else if (e.key === '+' || e.key === '=') handleZoomIn();
      else if (e.key === '-') handleZoomOut();
      else if (e.key === '0') resetLightboxTransform();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isZoomLightboxOpen, activeIndex, product?._id, productImages.length]);

  useEffect(() => {
    let cancelled = false;
    const loadProductData = async () => {
      if (!slug) return;
      setLoading(true);
      setProduct(null);
      setReviews([]);
      try {
        const data = await productService.getByIdOrSlug(slug);
        if (cancelled) return;
        if (data && data.product) {
          setProduct(data.product);
          const validImages = (data.product.images || [])
            .map((img: string) => img?.trim())
            .filter(Boolean)
            .slice(0, 6);
          setActiveImage(validImages[0] || '');
          setQuantity(1);

          const initialSuggestions: Product[] = Array.isArray(data.relatedProducts)
            ? data.relatedProducts
            : [];
          setRelatedProducts(initialSuggestions.slice(0, 5));
          // Render main product immediately without blocking on reviews or extra suggestions
          setLoading(false);

          const fallbackSuggestionsPromise =
            initialSuggestions.length < 5
              ? productService
                  .getAll({ limit: 12, sort: 'popular' })
                  .then((allRes) => {
                    if (cancelled) return;
                    let suggestions = [...initialSuggestions];
                    const pool: Product[] = Array.isArray(allRes?.data) ? allRes.data : [];
                    const seen = new Set<string>([
                      data.product._id,
                      ...suggestions.map((p) => p._id),
                    ]);
                    for (const item of pool) {
                      if (suggestions.length >= 5) break;
                      if (item && item._id && !seen.has(item._id)) {
                        seen.add(item._id);
                        suggestions.push(item);
                      }
                    }
                    setRelatedProducts(suggestions.slice(0, 5));
                  })
                  .catch(() => {
                    // Keep initial suggestions if fallback fetch fails
                  })
              : Promise.resolve();

          const reviewsPromise = reviewService
            .getByProduct(data.product._id)
            .then((revs) => {
              if (!cancelled) setReviews(revs || []);
            })
            .catch(() => {
              if (!cancelled) setReviews([]);
            });

          await Promise.allSettled([fallbackSuggestionsPromise, reviewsPromise]);
        }
      } catch (err) {
        if (!cancelled) console.error('Error fetching product details:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProductData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className={`${DETAIL} w-full bg-[#FAF8F5] py-16`}>
        <div className={`${WRAP} grid animate-pulse grid-cols-1 gap-12 lg:grid-cols-3`}>
          <div className="space-y-4">
            <div className="h-10 w-3/4 rounded bg-[#f3f3f1]" />
            <div className="aspect-square w-full rounded-[6px] bg-[#f3f3f1]" />
          </div>
          <div className="space-y-4">
            <div className="h-6 w-1/2 rounded bg-[#f3f3f1]" />
            <div className="h-48 rounded bg-[#f3f3f1]" />
          </div>
          <div className="space-y-4">
            <div className="h-6 w-1/2 rounded bg-[#f3f3f1]" />
            <div className="h-48 rounded bg-[#f3f3f1]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div
        className={`${DETAIL} mx-auto max-w-md bg-[#FAF8F5] px-4 py-28 text-center text-[#0b0b0b]`}
      >
        <h2 className={`${HEAD} m-0 text-[28px] font-normal uppercase`}>Formulation Not Found</h2>
        <p className="mt-3 text-[15px] text-[#6b6b6b]">
          The formulation you are looking for is unavailable or discontinued.
        </p>
        <Link
          to="/shop"
          className={`${TECH} mt-8 inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b]`}
        >
          Return to products
        </Link>
      </div>
    );
  }

  const safeIngredients = (product.ingredients || []).map((s) => s?.trim()).filter(Boolean);
  const safeBenefits = (product.keyBenefits || []).map((s) => s?.trim()).filter(Boolean);
  const safeHowToUse = (product.howToUse || []).map((s) => s?.trim()).filter(Boolean);
  const safeSkinType = (product.skinType || []).map((s) => s?.trim()).filter(Boolean);
  const safeComboItems = (product.comboItems || []).map((s) => s?.trim()).filter(Boolean);

  const hasDiscount = product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? product.discountPercentage ||
      Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const avgRating = reviews.length
    ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
    : product.rating || 0;

  // Only show admin-provided key actives (no fallback to ingredients or placeholder images)
  const keyActivesList: KeyActive[] = (product.keyActives || [])
    .filter((a) => a?.name?.trim())
    .slice(0, 4);

  const cartThumbnail =
    (product.images || []).find((img) => img?.trim() && !isVideoUrl(img)) || primaryImage;

  const handleAddToCart = () => {
    dispatch(
      addToCart({
        productId: product._id,
        product,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        image: cartThumbnail,
        size: product.size || '',
        quantity,
      })
    );
    dispatch(toggleCartDrawer(true));
  };

  const handleBuyNow = () => {
    dispatch(
      addToCart({
        productId: product._id,
        product,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        image: cartThumbnail,
        size: product.size || '',
        quantity,
      })
    );
    navigate('/checkout');
  };

  const handleQuickAddRelated = (e: React.MouseEvent, rel: Product) => {
    e.preventDefault();
    e.stopPropagation();
    if (rel.stock <= 0) return;
    const cover = (rel.images || []).find((im) => im && !isVideoUrl(im)) || rel.images?.[0] || '';
    dispatch(
      addToCart({
        productId: rel._id,
        product: rel,
        name: rel.name,
        price: rel.price,
        originalPrice: rel.originalPrice || rel.price,
        image: cover,
        size: rel.size || '',
        quantity: 1,
      })
    );
    setQuickAddedId(rel._id);
    setTimeout(() => setQuickAddedId(null), 1500);
  };

  const userExistingReview = user
    ? reviews.find(
        (r) =>
          r.user?._id === user._id ||
          (user.email && (r.user as any)?.email === user.email)
      )
    : null;

  const handleOpenReviewForm = () => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    if (userExistingReview) {
      setReviewRating(userExistingReview.rating || 5);
      setReviewTitle(userExistingReview.title || '');
      setReviewComment(userExistingReview.comment || '');
      setExistingImages(userExistingReview.images || []);
      setReviewImages([]);
      setImagePreviews([]);
    } else {
      setReviewRating(5);
      setReviewTitle('');
      setReviewComment('');
      setExistingImages([]);
      setReviewImages([]);
      setImagePreviews([]);
    }
    setShowReviewForm((v) => !v);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const availableSlots = 5 - (existingImages.length + reviewImages.length);
    if (availableSlots <= 0) {
      alert('You can attach a maximum of 5 photos per review.');
      return;
    }
    const validFiles: File[] = [];
    const newPreviews: string[] = [];
    for (const file of files.slice(0, availableSlots)) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 10 * 1024 * 1024) continue;
      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }
    setReviewImages((prev) => [...prev, ...validFiles]);
    setImagePreviews((prev) => [...prev, ...newPreviews]);
  };

  const handleRemoveNewImage = (index: number) => {
    setReviewImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleRemoveExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    setReviewSubmitting(true);
    setReviewMessage('');
    try {
      const formData = new FormData();
      formData.append('rating', String(reviewRating));
      formData.append('title', reviewTitle);
      formData.append('comment', reviewComment);
      if (existingImages.length > 0) {
        formData.append('images', JSON.stringify(existingImages));
      }
      reviewImages.forEach((file) => formData.append('images', file));

      const res = await reviewService.create(product._id, formData);
      setReviewMessage(
        res.message ||
          'Thank you for your review. It has been submitted and will appear once approved.'
      );
      setReviewTitle('');
      setReviewComment('');
      setReviewImages([]);
      setImagePreviews((prev) => {
        prev.forEach((url) => URL.revokeObjectURL(url));
        return [];
      });
      setExistingImages([]);
      setShowReviewForm(false);

      const updatedRevs = await reviewService.getByProduct(product._id);
      setReviews(updatedRevs || []);
    } catch (err: any) {
      setReviewMessage(err.response?.data?.message || err.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      setDeletingReviewId(reviewId);
      await reviewService.delete(reviewId);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete review');
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <div
      className={`${DETAIL} w-full bg-[#FAF8F5] text-[#0b0b0b]`}
    >
      {/* Breadcrumb bar */}
      <div className="border-b border-[#e6e6e6] py-3.5">
        <nav
          aria-label="Breadcrumb"
          className={`${WRAP} flex flex-wrap items-center gap-2 text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`}
        >
          <Link to="/" className="hover:text-[#0b0b0b]">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#0b0b0b]">
            Product
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                to={`/shop?category=${encodeURIComponent(product.category)}`}
                className="hover:text-[#0b0b0b]"
              >
                {product.category}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="truncate text-[#0b0b0b]">{product.name}</span>
        </nav>
      </div>

      {/* MAIN 3-COLUMN PRODUCT SECTION (.pd) */}
      <section
        className={`${WRAP} grid grid-cols-1 gap-[clamp(28px,4vw,72px)] pb-14 pt-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)] lg:pt-12`}
      >
        {/* COLUMN 1: Name, price, gallery, tagline, buy buttons */}
        <div>
          <div className="border-b border-[#0b0b0b] pb-3">
            <h1
              className={`${HEAD} m-0 text-[clamp(28px,2.7vw,42px)] font-normal uppercase leading-[1.05] tracking-[0.01em] [text-wrap:balance]`}
            >
              {product.name}
            </h1>
          </div>

          <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-3">
            {product.size?.trim() ? (
              <span className="text-[12px] uppercase tracking-[0.05em] text-[#6b6b6b]">
                {product.size}
              </span>
            ) : (
              <span />
            )}
            <span className={`${TECH} inline-flex items-baseline gap-2 whitespace-nowrap`}>
              {hasDiscount && (
                <s className="text-[16px] text-[#6b6b6b]">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </s>
              )}
              <b className="text-[26px] font-semibold">
                ₹{product.price.toLocaleString('en-IN')}
              </b>
              {discountPercent > 0 && (
                <em className="rounded-[5px] border border-[#0b0b0b] px-1.5 py-0.5 text-[12px] font-semibold not-italic">
                  −{discountPercent}%
                </em>
              )}
            </span>
          </div>

          {/* Gallery (.gal) — shown only when product has real media */}
          {productImages.length > 0 && (
            <div
              className="mt-6"
              onMouseEnter={() => setGalHovered(true)}
              onMouseLeave={() => setGalHovered(false)}
            >
              <div
                className="relative aspect-square overflow-hidden rounded-[6px] bg-[#f3f3f1] select-none"
                onTouchStart={(e) => {
                  (e.currentTarget as HTMLDivElement).dataset.touchX = String(e.touches[0].clientX);
                }}
                onTouchEnd={(e) => {
                  const startX = Number((e.currentTarget as HTMLDivElement).dataset.touchX || 0);
                  const delta = e.changedTouches[0].clientX - startX;
                  if (Math.abs(delta) > 40) {
                    if (delta < 0) goNextImage();
                    else goPrevImage();
                  }
                }}
              >
                {isVideoUrl(primaryImage) ? (
                  <video
                    key={primaryImage}
                    src={getImageUrl(primaryImage)}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div
                    className="h-full w-full cursor-zoom-in overflow-hidden"
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'mouse') return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoverOrigin({
                        x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)),
                        y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)),
                      });
                      setIsHoverZoom(true);
                    }}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'mouse') return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoverOrigin({
                        x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)),
                        y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)),
                      });
                    }}
                    onPointerLeave={() => setIsHoverZoom(false)}
                    onClick={handleOpenZoomLightbox}
                    title="Hover to zoom · Click for full screen"
                  >
                    <img
                      key={primaryImage}
                      src={getImageUrl(primaryImage)}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      style={{
                        transformOrigin: `${hoverOrigin.x}% ${hoverOrigin.y}%`,
                        transform: isHoverZoom ? 'scale(2.1)' : 'scale(1)',
                      }}
                      className="h-full w-full object-cover object-center transition-transform duration-150 ease-out will-change-transform"
                    />
                  </div>
                )}

                {/* Wishlist button */}
                <button
                  type="button"
                  onPointerEnter={() => setIsHoverZoom(false)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isAuthenticated) {
                      navigate('/auth');
                      return;
                    }
                    dispatch(toggleWishlistItem(product));
                  }}
                  aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#e6e6e6] bg-white/85 text-[#0b0b0b] transition-colors hover:border-[#0b0b0b]"
                >
                  <Heart className={`h-4 w-4 ${isInWishlist ? 'fill-current' : ''}`} />
                </button>

                {/* Prev / Next arrows */}
                {productImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onPointerEnter={() => setIsHoverZoom(false)}
                      onClick={(e) => {
                        e.stopPropagation();
                        goPrevImage();
                      }}
                      aria-label="Previous picture"
                      className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#e6e6e6] bg-white/85 text-[#0b0b0b] transition-colors hover:border-[#0b0b0b]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onPointerEnter={() => setIsHoverZoom(false)}
                      onClick={(e) => {
                        e.stopPropagation();
                        goNextImage();
                      }}
                      aria-label="Next picture"
                      className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#e6e6e6] bg-white/85 text-[#0b0b0b] transition-colors hover:border-[#0b0b0b]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>

                    {/* Auto-play / Pause pill (.gauto) */}
                    <button
                      type="button"
                      onPointerEnter={() => setIsHoverZoom(false)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setAutoPlay((p) => !p);
                      }}
                      aria-pressed={autoPlay}
                      className={`${DETAIL} absolute bottom-3 right-3 z-10 min-h-[36px] rounded-[10px] border border-[#e6e6e6] bg-white/85 px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#0b0b0b]`}
                    >
                      {autoPlay ? 'Pause' : 'Auto-play'}
                    </button>
                  </>
                )}

                {/* Zoom trigger button */}
                {!isVideoUrl(primaryImage) && primaryImage && (
                  <button
                    type="button"
                    onPointerEnter={() => setIsHoverZoom(false)}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenZoomLightbox();
                    }}
                    aria-label="Full screen zoom"
                    className={`${DETAIL} absolute bottom-3 left-3 z-10 inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-[#e6e6e6] bg-white/85 px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#0b0b0b]`}
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>Zoom</span>
                  </button>
                )}
              </div>

              {/* Thumbnail strip (.gthumbs) */}
              {productImages.length > 1 && (
                <div
                  className="mt-2.5 grid gap-2.5"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(4, productImages.length)}, minmax(0, 1fr))`,
                  }}
                >
                  {productImages.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => selectProductImage(img)}
                      aria-label={`Show picture ${idx + 1}`}
                      aria-current={activeIndex === idx ? 'true' : undefined}
                      className={`relative aspect-square overflow-hidden rounded-[5px] border bg-[#f3f3f1] p-0 transition-colors ${
                        activeIndex === idx
                          ? 'border-[#0b0b0b]'
                          : 'border-transparent hover:border-[#e6e6e6]'
                      }`}
                    >
                      {isVideoUrl(img) ? (
                        <video
                          src={getImageUrl(img)}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover object-center"
                        />
                      ) : (
                        <img
                          src={getImageUrl(img)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover object-center"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tagline (.ptag) & Description */}
          {(product.subtitle || product.tag) && (
            <p
              className={`${TECH} mb-0 mt-4 text-[13px] font-medium uppercase tracking-[0.06em] text-[#6b6b6b]`}
            >
              {product.subtitle || product.tag}
            </p>
          )}
          {product.description && (
            <p className="mb-0 mt-3 whitespace-pre-line text-[15px] leading-[1.6] text-[#6b6b6b]">
              {product.description}
            </p>
          )}

          {/* Stock & Quantity row */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-[10px] border border-[#e6e6e6]">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-10 w-10 items-center justify-center disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className={`${TECH} min-w-[30px] text-center text-[14px] font-medium`}>
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity(Math.min(product.stock || 99, quantity + 1))}
                disabled={quantity >= product.stock}
                aria-label="Increase quantity"
                className="flex h-10 w-10 items-center justify-center disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <span className={`${DETAIL} text-[12px] font-medium uppercase tracking-[0.09em]`}>
              {product.stock > 10 ? (
                <span className="text-[#6b6b6b]">In stock</span>
              ) : product.stock > 0 ? (
                <span>Only {product.stock} left</span>
              ) : (
                <span className="text-red-600">Sold out</span>
              )}
            </span>
          </div>

          {/* Buy Buttons (.buy) */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              className={`${TECH} inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-transparent px-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0b0b0b] transition-colors hover:bg-[#0b0b0b] hover:text-white disabled:opacity-40`}
            >
              Add to bag
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={product.stock <= 0}
              className={`${TECH} inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b] disabled:opacity-40`}
            >
              Buy
            </button>
          </div>
        </div>

        {/* COLUMN 2: Ingredients + Benefits + Skin Type */}
        <div>
          {((product.isCombo && safeComboItems.length > 0) || safeIngredients.length > 0) && (
            <>
              <h2
                className={`${HEAD} mb-3 mt-0 text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
              >
                {product.isCombo && safeComboItems.length > 0 ? 'What’s inside' : 'Ingredients'}
              </h2>
              <ul className="m-0 mb-11 list-none border-t border-[#0b0b0b] p-0">
                {product.isCombo && safeComboItems.length > 0
                  ? safeComboItems.map((item, idx) => (
                      <li
                        key={idx}
                        className="grid gap-0.5 border-b border-[#e6e6e6] py-3"
                      >
                        <b className={`${TECH} text-[15px] font-medium leading-[1.35]`}>{item}</b>
                      </li>
                    ))
                  : safeIngredients.map((ing, idx) => (
                      <li
                        key={idx}
                        className="grid gap-0.5 border-b border-[#e6e6e6] py-3"
                      >
                        <b className={`${TECH} text-[15px] font-medium leading-[1.35]`}>{ing}</b>
                      </li>
                    ))}
              </ul>
            </>
          )}

          {safeBenefits.length > 0 && (
            <>
              <h2
                className={`${HEAD} mb-3 mt-0 text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
              >
                Benefits
              </h2>
              <ul className="m-0 mb-10 list-none border-t border-[#0b0b0b] p-0">
                {safeBenefits.map((ben, idx) => (
                  <li
                    key={idx}
                    className="border-b border-[#e6e6e6] py-3"
                  >
                    <b className={`${TECH} text-[15px] font-medium leading-[1.4]`}>{ben}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
          {/* Skin types & assurances */}
          <div className="space-y-4">
            {safeSkinType.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`${DETAIL} text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`}
                >
                  Suitable for
                </span>
                {safeSkinType.map((st) => (
                  <span
                    key={st}
                    className={`${TECH} rounded-full border border-[#e6e6e6] px-3 py-1 text-[12px] font-medium`}
                  >
                    {st}
                  </span>
                ))}
              </div>
            )}
         
          </div>
        </div>

        {/* COLUMN 3: How to use + Reviews */}
        <div>
          {safeHowToUse.length > 0 && (
            <>
              <h2
                className={`${HEAD} mb-3 mt-0 text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
              >
                How to use
              </h2>
              <ol className="m-0 mb-11 list-none border-t border-[#0b0b0b] p-0">
                {safeHowToUse.map((step, idx) => (
                  <li
                    key={idx}
                    className="grid grid-cols-[30px_1fr] border-b border-[#e6e6e6] py-3 text-[15px] leading-[1.55]"
                  >
                    <span className={`${TECH} text-[13px] font-medium leading-[1.7] text-[#6b6b6b]`}>
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </>
          )}

          {/* Reviews (.rev) */}
          <div id="reviews-section">
            <div className="mb-3">
              <StarRow value={avgRating} />
            </div>
            <h2
              className={`${HEAD} mb-3 mt-0 text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
            >
              Reviews
            </h2>
            <p className="mb-2 mt-0 text-[15px] text-[#6b6b6b]">
              {reviews.length > 0
                ? `${avgRating.toFixed(1)} out of 5 · ${reviews.length} review${
                    reviews.length > 1 ? 's' : ''
                  }`
                : 'No reviews yet. Be the first to review this product.'}
            </p>

            {reviewMessage && (
              <div className="my-3 rounded-[6px] border border-[#0b0b0b] p-3 text-[13px]">
                {reviewMessage}
              </div>
            )}

            {/* Review items */}
            <div>
              {reviews.map((rev) => {
                const isOwn =
                  user &&
                  (rev.user?._id === user._id || (rev.user as any)?.email === user.email);
                return (
                  <blockquote
                    key={rev._id}
                    className="m-0 border-b border-[#e6e6e6] py-3.5"
                  >
                    <StarRow value={rev.rating} small />
                    {rev.title && (
                      <p className={`${TECH} mb-0.5 mt-1.5 text-[14px] font-semibold`}>
                        {rev.title}
                      </p>
                    )}
                    <p className="my-1 text-[15px] leading-[1.55]">{rev.comment}</p>

                    {rev.images && rev.images.length > 0 && (
                      <div className="my-2 flex flex-wrap gap-2">
                        {rev.images.map((img, idx) => {
                          const fullUrl = getImageUrl(img);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setSelectedReviewPhoto({
                                  src: fullUrl,
                                  title: rev.title || 'Customer Photo',
                                  desc: `Uploaded by ${rev.user?.name || 'Hydra Customer'}`,
                                })
                              }
                              className="h-12 w-12 overflow-hidden rounded-[4px] border border-[#e6e6e6] bg-[#f3f3f1]"
                            >
                              <img
                                src={fullUrl}
                                alt={`Review photo ${idx + 1}`}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <cite
                        className={`${DETAIL} text-[12px] font-medium not-italic uppercase tracking-[0.06em] text-[#6b6b6b]`}
                      >
                        {rev.user?.name || 'Hydra Customer'}
                        {!rev.isApproved ? ' · Pending approval' : ''}
                      </cite>
                      {isOwn && (
                        <div className="flex items-center gap-3 text-[12px]">
                          <button
                            type="button"
                            onClick={() => {
                              setReviewRating(rev.rating || 5);
                              setReviewTitle(rev.title || '');
                              setReviewComment(rev.comment || '');
                              setExistingImages(rev.images || []);
                              setReviewImages([]);
                              setImagePreviews([]);
                              setShowReviewForm(true);
                            }}
                            className="underline underline-offset-4"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingReviewId === rev._id}
                            onClick={() => handleDeleteReview(rev._id)}
                            className="inline-flex items-center gap-1 text-red-600 underline underline-offset-4"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </blockquote>
                );
              })}
            </div>

            {/* Write a review toggle (.wr) */}
            <div className="mt-3.5">
              <button
                type="button"
                onClick={handleOpenReviewForm}
                className={`${TECH} inline-flex min-h-[44px] items-center border-b border-[#0b0b0b] text-[13px] font-semibold uppercase tracking-[0.08em]`}
              >
                {showReviewForm
                  ? 'Close review form'
                  : userExistingReview
                  ? 'Edit your review'
                  : 'Write a review'}
              </button>

              {showReviewForm && (
                <form onSubmit={handleReviewSubmit} className="mt-4 grid gap-3">
                  <div>
                    <span
                      className={`${DETAIL} mb-1 block text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`}
                    >
                      Your rating
                    </span>
                    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={reviewRating === n}
                          aria-label={`${n} star${n > 1 ? 's' : ''}`}
                          onClick={() => setReviewRating(n)}
                          className="flex h-10 w-10 items-center justify-center"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="h-6 w-6"
                            fill={n <= reviewRating ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="1.2"
                          >
                            <path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" />
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rvTitle"
                      className={`${DETAIL} mb-1 block text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`}
                    >
                      Headline
                    </label>
                    <input
                      id="rvTitle"
                      required
                      maxLength={80}
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Short summary of your experience"
                      className="w-full rounded-[6px] border border-[#e6e6e6] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#0b0b0b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rvText"
                      className={`${DETAIL} mb-1 block text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`}
                    >
                      Your review
                    </label>
                    <textarea
                      id="rvText"
                      required
                      rows={3}
                      maxLength={600}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="How did your skin feel?"
                      className="w-full rounded-[6px] border border-[#e6e6e6] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#0b0b0b] focus:outline-none"
                    />
                  </div>

                  {/* Optional photo upload */}
                  <div>
                    {(existingImages.length > 0 || imagePreviews.length > 0) && (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {existingImages.map((img, idx) => (
                          <div
                            key={`ex-${idx}`}
                            className="relative h-14 w-14 overflow-hidden rounded-[4px] border border-[#e6e6e6]"
                          >
                            <img
                              src={getImageUrl(img)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveExistingImage(idx)}
                              className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#0b0b0b] text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                        {imagePreviews.map((url, idx) => (
                          <div
                            key={`nw-${idx}`}
                            className="relative h-14 w-14 overflow-hidden rounded-[4px] border border-[#0b0b0b]"
                          >
                            <img src={url} alt="" className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleRemoveNewImage(idx)}
                              className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#0b0b0b] text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {existingImages.length + reviewImages.length < 5 && (
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-dashed border-[#6b6b6b] px-3 py-2.5 text-[13px] text-[#6b6b6b] hover:border-[#0b0b0b] hover:text-[#0b0b0b]">
                        <Camera className="h-4 w-4" />
                        <span>Add photos (optional, up to 5)</span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageChange}
                        />
                      </label>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className={`${TECH} inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b] disabled:opacity-50`}
                  >
                    {reviewSubmitting
                      ? 'Submitting…'
                      : userExistingReview
                      ? 'Update review'
                      : 'Post review'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* KEY ACTIVES ROW (.mols) — only shown when admin adds keyActives */}
      {keyActivesList.length > 0 && (
        <section
          className={`${WRAP} border-t border-[#e6e6e6] pb-8 pt-14`}
        >
          <h2
            className={`${HEAD} mb-9 mt-0 text-center text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
          >
            Key actives
          </h2>
          <div
            className={`mx-auto grid gap-x-[clamp(20px,3vw,56px)] gap-y-10 ${
              keyActivesList.length === 1
                ? 'max-w-[260px] grid-cols-1'
                : keyActivesList.length === 2
                ? 'max-w-[580px] grid-cols-2'
                : keyActivesList.length === 3
                ? 'max-w-[880px] grid-cols-2 sm:grid-cols-3'
                : 'max-w-[1180px] grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {keyActivesList.map(({ name, image, subtitle }, idx) => (
              <figure key={`${name}-${idx}`} className="group m-0 text-center">
                <ActiveOrbImage image={image} alt={name} />
                <figcaption>
                  <b className={`${HEAD} mt-7 block text-[19px] font-normal uppercase leading-[1.2]`}>
                    {name}
                  </b>
                  {subtitle?.trim() && (
                    <span
                      className={`${TECH} mt-1 block text-[14px] font-medium text-[#6b6b6b]`}
                    >
                      {subtitle.trim()}
                    </span>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* YOU MAY ALSO LIKE (.sug) */}
      {relatedProducts.length > 0 && (
        <section
          className={`${WRAP} border-t border-[#e6e6e6] pb-16 pt-14`}
        >
          <h2
            className={`${HEAD} mb-9 mt-0 text-center text-[22px] font-normal uppercase leading-[1.1] tracking-[0.02em]`}
          >
            You may also like
          </h2>
          <div className="grid grid-cols-2 gap-[clamp(16px,2.4vw,36px)] sm:grid-cols-3 lg:grid-cols-5">
            {relatedProducts.slice(0, 5).map((rel) => {
              const cover =
                (rel.images || []).find((im) => im && !isVideoUrl(im)) || rel.images?.[0] || '';
              const relDiscount =
                rel.originalPrice > rel.price
                  ? Math.round(((rel.originalPrice - rel.price) / rel.originalPrice) * 100)
                  : 0;
              return (
                <Link
                  key={rel._id}
                  to={`/shop/${rel.slug || rel._id}`}
                  className="group block text-inherit no-underline"
                >
                  <div className="relative aspect-square overflow-hidden rounded-[4px] bg-[#f3f3f1]">
                    {cover && (
                      <img
                        src={getImageUrl(cover, { width: 480 })}
                        alt={rel.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    {relDiscount > 0 && (
                      <span
                        className={`${TECH} absolute left-2.5 top-2.5 rounded-[5px] border border-[#0b0b0b] bg-white px-1.5 py-1 text-[11px] font-semibold leading-none`}
                      >
                        −{relDiscount}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleQuickAddRelated(e, rel)}
                      disabled={rel.stock <= 0}
                      className={`${TECH} absolute bottom-2 left-2 right-2 flex min-h-[38px] items-center justify-center gap-1 rounded-[10px] bg-[#0b0b0b] text-[12px] font-semibold uppercase tracking-[0.08em] text-white transition-all sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100`}
                    >
                      {quickAddedId === rel._id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </>
                      ) : rel.stock <= 0 ? (
                        'Sold out'
                      ) : (
                        'Add to bag'
                      )}
                    </button>
                  </div>
                  <h3 className={`${TECH} mb-1 mt-3.5 line-clamp-2 text-[14px] font-medium leading-[1.3]`}>
                    {rel.name}
                  </h3>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-[12px] uppercase tracking-[0.05em] text-[#6b6b6b]">
                      {rel.size || rel.category}
                    </span>
                    <span className={`${TECH} inline-flex items-baseline gap-1.5 whitespace-nowrap`}>
                      {rel.originalPrice > rel.price && (
                        <s className="text-[12px] text-[#6b6b6b]">
                          ₹{rel.originalPrice.toLocaleString('en-IN')}
                        </s>
                      )}
                      <b className="text-[15px] font-semibold">
                        ₹{rel.price.toLocaleString('en-IN')}
                      </b>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Full-Screen Zoom Lightbox Modal */}
      {isZoomLightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-md select-none"
          onClick={handleCloseZoomLightbox}
        >
          <div
            className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/50 px-4 py-3.5 text-white sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <h3 className={`${HEAD} m-0 truncate text-sm uppercase sm:text-base`}>
                {product.name}
              </h3>
              <p className="m-0 text-[11px] text-white/65">
                Picture {activeIndex + 1} of {productImages.length || 1}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!isVideoUrl(primaryImage) && (
                <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-1.5 py-1">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={lightboxZoom <= 1}
                    aria-label="Zoom out"
                    className="rounded-full p-1.5 hover:bg-white/15 disabled:opacity-35"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className={`${TECH} min-w-[46px] text-center text-xs font-semibold`}>
                    {Math.round(lightboxZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={lightboxZoom >= 4}
                    aria-label="Zoom in"
                    className="rounded-full p-1.5 hover:bg-white/15 disabled:opacity-35"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  {lightboxZoom > 1 && (
                    <button
                      type="button"
                      onClick={resetLightboxTransform}
                      aria-label="Reset zoom"
                      className="rounded-full p-1.5 hover:bg-white/15"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={handleCloseZoomLightbox}
                aria-label="Close zoom viewer"
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="relative flex flex-1 touch-none items-center justify-center overflow-hidden p-4 sm:p-8"
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => {
              if (isVideoUrl(primaryImage)) return;
              const delta = e.deltaY < 0 ? 0.25 : -0.25;
              setLightboxZoom((z) => {
                const next = Math.min(4, Math.max(1, Number((z + delta).toFixed(2))));
                if (next <= 1) setLightboxPan({ x: 0, y: 0 });
                return next;
              });
            }}
            onPointerDown={(e) => {
              if (isVideoUrl(primaryImage) || e.pointerType === 'touch' || lightboxZoom <= 1) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setIsDraggingLightbox(true);
              didDragRef.current = false;
              dragStartRef.current = {
                x: e.clientX,
                y: e.clientY,
                panX: lightboxPan.x,
                panY: lightboxPan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!isDraggingLightbox || e.pointerType === 'touch') return;
              const dx = e.clientX - dragStartRef.current.x;
              const dy = e.clientY - dragStartRef.current.y;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDragRef.current = true;
              setLightboxPan({
                x: dragStartRef.current.panX + dx,
                y: dragStartRef.current.panY + dy,
              });
            }}
            onPointerUp={() => setIsDraggingLightbox(false)}
            onPointerCancel={() => setIsDraggingLightbox(false)}
            onTouchStart={(e) => {
              if (isVideoUrl(primaryImage)) return;
              if (e.touches.length === 2) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                pinchStartRef.current = { dist: Math.hypot(dx, dy), zoom: lightboxZoom };
              }
            }}
            onTouchMove={(e) => {
              if (isVideoUrl(primaryImage)) return;
              if (e.touches.length === 2 && pinchStartRef.current) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const ratio = Math.hypot(dx, dy) / Math.max(1, pinchStartRef.current.dist);
                const next = Math.min(4, Math.max(1, Number((pinchStartRef.current.zoom * ratio).toFixed(2))));
                setLightboxZoom(next);
                if (next <= 1) setLightboxPan({ x: 0, y: 0 });
              }
            }}
            onTouchEnd={() => {
              pinchStartRef.current = null;
              setIsDraggingLightbox(false);
            }}
          >
            {primaryImage && (
              <img
                src={getImageUrl(primaryImage)}
                alt={product.name}
                draggable={false}
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  if (lightboxZoom > 1) resetLightboxTransform();
                  else setLightboxZoom(2.25);
                }}
                style={{
                  transform: `translate3d(${lightboxPan.x}px, ${lightboxPan.y}px, 0) scale(${lightboxZoom})`,
                }}
                className="max-h-[75vh] max-w-full cursor-zoom-in rounded-[6px] bg-[#f3f3f1] object-contain p-4 transition-transform duration-150 ease-out"
              />
            )}
            {productImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrevImage}
                  aria-label="Previous image"
                  className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNextImage}
                  aria-label="Next image"
                  className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Review Photo Lightbox Modal */}
      {selectedReviewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setSelectedReviewPhoto(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[10px] border border-[#e6e6e6] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e6e6e6] px-5 py-4">
              <div>
                <h3 className={`${HEAD} m-0 text-base uppercase`}>{selectedReviewPhoto.title}</h3>
                <p className="m-0 mt-0.5 text-xs text-[#6b6b6b]">
                  {selectedReviewPhoto.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReviewPhoto(null)}
                className="rounded-full p-2 hover:bg-[#f3f3f1]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center justify-center overflow-auto bg-[#f3f3f1] p-4">
              <img
                src={selectedReviewPhoto.src}
                alt={selectedReviewPhoto.title}
                className="max-h-[72vh] max-w-full rounded-[4px] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailsPage;
