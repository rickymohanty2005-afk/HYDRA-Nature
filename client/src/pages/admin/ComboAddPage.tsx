import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Layers,
  Plus,
  UploadCloud,
  X,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  Eye,
  Sparkles,
  Loader2,
  Package,
} from 'lucide-react';
import { productService } from '../../services/productService';
import { Product } from '../../types';
import { getImageUrl } from '../../utils/imageUrl';

const MAX_COMBO_IMAGES = 6;
const COMBO_TAGS = ['Combo Offer', 'Best Value', 'Limited Set', 'Best Seller', 'New'];

const labelCls = 'mb-1.5 block text-[13px] font-medium text-[#13382B]';
const inputCls =
  'w-full rounded-[10px] border border-[#E2DBD1] bg-white px-3.5 py-2.5 text-[13px] text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#13382B] focus:outline-none focus:ring-2 focus:ring-[#13382B]/10';

export const ComboAddPage: React.FC = () => {
  const [combos, setCombos] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCombo, setEditingCombo] = useState<Product | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [comboItemsText, setComboItemsText] = useState('');
  const [price, setPrice] = useState<number>(799);
  const [originalPrice, setOriginalPrice] = useState<number>(1199);
  const [stock, setStock] = useState<number>(50);
  const [size, setSize] = useState('2-Piece Combo');
  const [tag, setTag] = useState('Combo Offer');
  const [keyBenefits, setKeyBenefits] = useState('Complete Daily Routine, Value Bundle Savings, Dermatologically Tested');
  const [ingredients, setIngredients] = useState('Niacinamide, Hyaluronic Acid, Botanical Extracts');
  const [howToUse, setHowToUse] = useState('Step 1: Cleanse face gently.\nStep 2: Apply serum or moisturizer evenly.');
  const [isActive, setIsActive] = useState(true);

  // Image upload state
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Feedback state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchCombos = async () => {
    setLoading(true);
    try {
      const res = await productService.getAll({ combo: true, all: true, limit: 50, sort: 'newest' });
      const list = Array.isArray(res.data) ? res.data : [];
      setCombos(list.filter((p: Product) => p.isCombo));
    } catch (err) {
      console.error('Failed to load combos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCombos();
  }, []);

  const resetForm = () => {
    setEditingCombo(null);
    setName('');
    setSubtitle('');
    setDescription('');
    setComboItemsText('');
    setPrice(799);
    setOriginalPrice(1199);
    setStock(50);
    setSize('2-Piece Combo');
    setTag('Combo Offer');
    setKeyBenefits('Complete Daily Routine, Value Bundle Savings, Dermatologically Tested');
    setIngredients('Niacinamide, Hyaluronic Acid, Botanical Extracts');
    setHowToUse('Step 1: Cleanse face gently.\nStep 2: Apply serum or moisturizer evenly.');
    setIsActive(true);
    setImages([]);
    setImageUrlInput('');
    setFormError('');
  };

  const startEdit = (combo: Product) => {
    setEditingCombo(combo);
    setName(combo.name || '');
    setSubtitle(combo.subtitle || '');
    setDescription(combo.description || '');
    setComboItemsText((combo.comboItems || []).join('\n'));
    setPrice(combo.price || 0);
    setOriginalPrice(combo.originalPrice || combo.price || 0);
    setStock(combo.stock ?? 50);
    setSize(combo.size || '2-Piece Combo');
    setTag(combo.tag || 'Combo Offer');
    setKeyBenefits((combo.keyBenefits || []).join(', '));
    setIngredients((combo.ingredients || []).join(', '));
    setHowToUse((combo.howToUse || []).join('\n'));
    setIsActive(combo.isActive !== false);
    setImages(combo.images || []);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = MAX_COMBO_IMAGES - images.length;
    if (remaining <= 0) {
      setFormError(`Maximum ${MAX_COMBO_IMAGES} photos allowed per combo.`);
      return;
    }

    const selected = Array.from(files).slice(0, remaining);
    setUploadingImage(true);
    setFormError('');
    try {
      const res = await productService.uploadMultipleImages(selected);
      const urls = res.imageUrls || [];
      setImages((prev) => [...prev, ...urls].slice(0, MAX_COMBO_IMAGES));
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= MAX_COMBO_IMAGES) {
      setFormError(`Maximum ${MAX_COMBO_IMAGES} photos allowed.`);
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setFormError('');
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Please enter a combo name.');
      return;
    }
    if (!description.trim()) {
      setFormError('Please enter a combo description.');
      return;
    }
    if (images.length === 0) {
      setFormError('Please upload or add at least one combo photo.');
      return;
    }

    const parsedComboItems = comboItemsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<Product> = {
      name: name.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      price: Number(price),
      originalPrice: Number(originalPrice || price),
      category: 'Skincare Sets',
      subcategory: 'Combos',
      tag: tag.trim() || 'Combo Offer',
      images,
      stock: Number(stock),
      size: size.trim() || '2-Piece Combo',
      skinType: ['All Skin Types'],
      ingredients: ingredients
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      keyBenefits: keyBenefits
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      howToUse: howToUse
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      isCombo: true,
      comboItems: parsedComboItems,
      isActive,
    };

    setSubmitting(true);
    try {
      if (editingCombo) {
        await productService.update(editingCombo._id, payload);
        showToast('Combo listing updated!');
      } else {
        await productService.create(payload);
        showToast('New combo listed! It will appear on the Homepage.');
      }
      resetForm();
      await fetchCombos();
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || 'Could not save combo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (combo: Product) => {
    const nextState = combo.isActive === false;
    try {
      await productService.update(combo._id, { isActive: nextState });
      setCombos((prev) => prev.map((c) => (c._id === combo._id ? { ...c, isActive: nextState } : c)));
      showToast(`${combo.name} is now ${nextState ? 'Active' : 'Draft'}`);
    } catch {
      alert('Failed to update combo status.');
    }
  };

  const handleDelete = async (combo: Product) => {
    if (!window.confirm(`Delete combo "${combo.name}"? This cannot be undone.`)) return;
    try {
      await productService.delete(combo._id);
      if (editingCombo?._id === combo._id) resetForm();
      setCombos((prev) => prev.filter((c) => c._id !== combo._id));
      showToast('Combo listing deleted.');
    } catch {
      alert('Failed to delete combo.');
    }
  };

  const activeCombos = combos.filter((c) => c.isActive !== false);
  const liveHomeIds = new Set(activeCombos.slice(0, 2).map((c) => c._id));
  const discountPct =
    originalPrice > price && originalPrice > 0
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  return (
    <div className="space-y-6 text-stone-800 antialiased">
      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[60] flex max-w-sm items-center gap-3 rounded-2xl bg-[#13382B] py-3 pl-4 pr-5 text-[13px] font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-[#85CED1]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#13382B]/75 hover:text-[#13382B] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Products
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#85CED1]/30 text-[#13382B]">
              <Layers className="h-5 w-5" />
            </span>
            <h2 className="font-serif text-[28px] font-semibold leading-tight text-[#13382B]">
              Combo Listing Manager
            </h2>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-stone-500">
            Create and manage skincare combo bundles. The latest <strong>2 active combos</strong> are automatically
            showcased in the modern Combo section on the Homepage.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#85CED1]/60 bg-[#85CED1]/15 px-4 py-2 text-xs font-semibold text-[#13382B] sm:self-auto">
          <Sparkles className="h-3.5 w-3.5 text-[#1E9AA3]" />
          <span>{Math.min(2, activeCombos.length)} / 2 Live on Homepage</span>
        </div>
      </header>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Add / Edit Combo Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-3xl border border-[#EDE8E1] bg-white p-5 sm:p-7 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#EDE8E1] pb-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#13382B]">
                {editingCombo ? `Edit Combo: ${editingCombo.name}` : 'Add New Combo Product'}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Fill in the bundle details, MRP &amp; combo price, and upload product photos.
              </p>
            </div>
            {editingCombo && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-[#EDE8E1] px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Name & Subtitle */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Combo Title *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Daily Radiance Glow Combo"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Short Tagline</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Cleanse + Hydrate 2-Step Ritual"
                className={inputCls}
              />
            </div>
          </div>

          {/* Pricing Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Combo Selling Price (₹) *</label>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Original MRP (₹) *</label>
              <input
                type="number"
                min={0}
                required
                value={originalPrice}
                onChange={(e) => setOriginalPrice(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Stock Quantity</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          {/* Live Price Preview */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EDE8E1] bg-[#FAF8F5] px-4 py-3 text-xs">
            <span className="font-medium text-stone-500">Storefront Price Preview:</span>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-base font-bold text-[#13382B]">
                ₹{Number(price || 0).toLocaleString('en-IN')}
              </span>
              {originalPrice > price && (
                <>
                  <span className="text-stone-500">
                    MRP <span className="line-through">₹{Number(originalPrice).toLocaleString('en-IN')}</span>
                  </span>
                  <span className="font-semibold text-[#2E6B48]">({discountPct}% off)</span>
                </>
              )}
            </div>
          </div>

          {/* Pack Size & Badge Tag */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Pack Size / Contents Label</label>
              <input
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="e.g. 2-Piece Set (100ml + 50ml)"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Highlight Badge</label>
              <select value={tag} onChange={(e) => setTag(e.target.value)} className={inputCls}>
                {COMBO_TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* What's Inside the Combo */}
          <div>
            <label className={labelCls}>What&apos;s Included in this Combo (one per line or comma-separated)</label>
            <textarea
              rows={3}
              value={comboItemsText}
              onChange={(e) => setComboItemsText(e.target.value)}
              placeholder={'Ultra Radiance Face Wash (100ml)\nHydra 24h Barrier Cream (50ml)'}
              className={inputCls}
            />
          </div>

          {/* Description */}
          <div>
            <label className={labelCls}>Combo Description *</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how the products in this combo work together for best results..."
              className={inputCls}
            />
          </div>

          {/* Key Benefits & Ingredients */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Key Benefits (comma separated)</label>
              <input
                type="text"
                value={keyBenefits}
                onChange={(e) => setKeyBenefits(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Key Ingredients (comma separated)</label>
              <input
                type="text"
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Combo Photos */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[13px] font-medium text-[#13382B]">
                Combo Photos * ({images.length}/{MAX_COMBO_IMAGES})
              </label>
              <span className="text-[11px] text-stone-400">First photo is the main cover</span>
            </div>

            {images.length > 0 && (
              <div className="mb-3 grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    className="relative aspect-square rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] overflow-hidden group"
                  >
                    <img
                      src={getImageUrl(img)}
                      alt={`Combo photo ${idx + 1}`}
                      className="w-full h-full object-contain p-1"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow"
                      aria-label="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 rounded bg-[#13382B]/85 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                        Cover
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files)}
              />
              <button
                type="button"
                disabled={uploadingImage || images.length >= MAX_COMBO_IMAGES}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#85CED1] bg-[#85CED1]/10 px-4 py-2.5 text-xs font-semibold text-[#13382B] hover:bg-[#85CED1]/20 disabled:opacity-50"
              >
                {uploadingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4" />
                )}
                <span>{uploadingImage ? 'Uploading...' : 'Upload Photos'}</span>
              </button>

              <div className="flex flex-1 gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste image URL..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="shrink-0 rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] px-3.5 text-xs font-semibold text-[#13382B] hover:bg-[#EDE8E1]/60"
                >
                  Add URL
                </button>
              </div>
            </div>
          </div>

          {/* Publish Toggle + Submit */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#EDE8E1] pt-4">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-stone-300 text-[#13382B] focus:ring-[#13382B]"
              />
              <span className="text-xs font-medium text-[#13382B]">
                Active &amp; visible in Homepage Combo section
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#85CED1] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0C241B] shadow-md hover:bg-[#6FBEC2] disabled:opacity-50 transition-colors"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>{editingCombo ? 'Save Combo Changes' : 'Publish Combo'}</span>
            </button>
          </div>
        </form>

        {/* Right: Existing Combo Listings */}
        <div className="xl:col-span-5 rounded-3xl border border-[#EDE8E1] bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#EDE8E1] pb-4 mb-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#13382B]">Listed Combos</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {combos.length} total • Top 2 active appear on Homepage
              </p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1].map((i) => (
                <div key={i} className="h-28 rounded-2xl bg-stone-100" />
              ))}
            </div>
          ) : combos.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#EDE8E1] bg-[#FAF8F5] p-8 text-center">
              <Package className="h-10 w-10 text-stone-400 mb-3" />
              <p className="font-serif text-base font-semibold text-[#13382B]">No Combos Listed Yet</p>
              <p className="mt-1 text-xs text-stone-500 max-w-xs">
                Use the form on the left to add up to 2 featured combo packs for your Homepage.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {combos.map((combo) => {
                const isLiveOnHome = liveHomeIds.has(combo._id);
                const homeSlot = isLiveOnHome
                  ? activeCombos.findIndex((c) => c._id === combo._id) + 1
                  : null;
                const comboDiscount =
                  combo.originalPrice > combo.price
                    ? Math.round(((combo.originalPrice - combo.price) / combo.originalPrice) * 100)
                    : 0;

                return (
                  <div
                    key={combo._id}
                    className={`rounded-2xl border p-3.5 transition-all ${
                      isLiveOnHome
                        ? 'border-[#85CED1] bg-[#FAF8F5]/70'
                        : 'border-[#EDE8E1] bg-white'
                    }`}
                  >
                    <div className="flex gap-3.5">
                      <div className="h-20 w-20 shrink-0 rounded-xl border border-[#EDE8E1] bg-white overflow-hidden flex items-center justify-center">
                        {combo.images?.[0] ? (
                          <img
                            src={getImageUrl(combo.images[0])}
                            alt={combo.name}
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-stone-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          {homeSlot && (
                            <span className="rounded-full bg-[#13382B] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#85CED1]">
                              Home Slot #{homeSlot}
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              combo.isActive !== false
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {combo.isActive !== false ? 'Active' : 'Draft'}
                          </span>
                        </div>

                        <h4 className="font-serif text-sm font-bold text-[#13382B] truncate">
                          {combo.name}
                        </h4>

                        <div className="mt-1 flex flex-wrap items-baseline gap-1.5 text-xs">
                          <span className="font-bold text-[#13382B]">
                            ₹{combo.price.toLocaleString('en-IN')}
                          </span>
                          {combo.originalPrice > combo.price && (
                            <>
                              <span className="text-[11px] text-stone-400">
                                MRP <span className="line-through">₹{combo.originalPrice.toLocaleString('en-IN')}</span>
                              </span>
                              <span className="text-[11px] font-semibold text-emerald-700">
                                ({comboDiscount}% off)
                              </span>
                            </>
                          )}
                        </div>

                        {combo.comboItems && combo.comboItems.length > 0 && (
                          <p className="mt-1 text-[11px] text-stone-500 truncate">
                            Includes: {combo.comboItems.join(' + ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#EDE8E1] pt-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(combo)}
                        className="text-[11px] font-semibold text-[#13382B] hover:underline"
                      >
                        {combo.isActive !== false ? 'Move to Draft' : 'Set Active'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/shop/${combo.slug || combo._id}`}
                          target="_blank"
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-[#13382B]"
                          title="Preview in Store"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => startEdit(combo)}
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-[#13382B]"
                          title="Edit Combo"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(combo)}
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete Combo"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComboAddPage;
