import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Package,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CreateProductInput, ADMIN_EMAILS } from '../lib/firebase';
import { Department, Product, ProductColor } from '../types/store';
import { formatNaira } from '../utils/catalogLogic';
import { ProductVisual } from './ProductVisual';

const DEPARTMENTS: Exclude<Department, 'All'>[] = [
  'Women',
  'Men',
  'Sports',
  'Home',
  'Beauty',
  'Jewellery',
  'Tech',
];

const PRESET_BRANDS = [
  'Blaze Atelier',
  'Nike',
  'Adidas Originals',
  'Zara',
  'Mango',
  'Apple',
  'Dyson',
  'Aesop',
  'Le Labo',
  'Birkenstock',
];

const PRESET_COLORS: ProductColor[] = [
  { name: 'Onyx Black', hex: '#111113' },
  { name: 'Blaze Ember', hex: '#FF4D1C' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Stone Ivory', hex: '#F5F2EB' },
  { name: 'Midnight Navy', hex: '#1E293B' },
  { name: 'Camel Tan', hex: '#C19A6B' },
  { name: 'Forest Olive', hex: '#3E503C' },
  { name: 'Charcoal Grey', hex: '#3F3F46' },
];

const CURATED_IMAGE_PRESETS = [
  {
    label: 'Charcoal Linen Tailored Blazer',
    url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=900&auto=format&fit=crop&q=80',
    dept: 'Women' as const,
  },
  {
    label: 'Ember Track Runner Sneakers',
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&auto=format&fit=crop&q=80',
    dept: 'Sports' as const,
  },
  {
    label: 'Minimalist Minimalist Timepiece',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&auto=format&fit=crop&q=80',
    dept: 'Jewellery' as const,
  },
  {
    label: 'Architectural Ceramic Table Lamp',
    url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&auto=format&fit=crop&q=80',
    dept: 'Home' as const,
  },
  {
    label: 'Studio Wireless Headphones',
    url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop&q=80',
    dept: 'Tech' as const,
  },
  {
    label: 'Botanical Hydrating Facial Oil',
    url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=900&auto=format&fit=crop&q=80',
    dept: 'Beauty' as const,
  },
];

export function AdminPortal() {
  const {
    adminOpen,
    setAdminOpen,
    user,
    isAdmin,
    authBusy,
    signIn,
    signOut,
    products,
    createProduct,
    toggleStock,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'create' | 'inventory'>('create');

  // Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Blaze Atelier');
  const [department, setDepartment] = useState<Exclude<Department, 'All'>>('Men');
  const [category, setCategory] = useState('Apparel');
  const [sizeType, setSizeType] = useState<'apparel' | 'footwear' | 'one-size'>('apparel');
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [selectedColors, setSelectedColors] = useState<ProductColor[]>([
    { name: 'Onyx Black', hex: '#111113' },
  ]);
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#FF4D1C');
  const [priceNgn, setPriceNgn] = useState<string>('45000');
  const [compareAtNgn, setCompareAtNgn] = useState<string>('60000');
  const [inStock, setInStock] = useState<boolean>(true);
  const [stockCount, setStockCount] = useState<string>('20');
  const [description, setDescription] = useState('');
  const [fitNote, setFitNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tag, setTag] = useState<'' | 'New Arrival' | 'Limited Run' | 'Best Seller'>('New Arrival');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Inventory filter state
  const [invSearch, setInvSearch] = useState('');
  const [invDept, setInvDept] = useState<Department>('All');
  const [invStockFilter, setInvStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [stockUpdatingId, setStockUpdatingId] = useState<string | null>(null);

  // Close on escape key
  useEffect(() => {
    if (!adminOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAdminOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adminOpen, setAdminOpen]);

  // Adjust default sizes when size type changes
  const handleSizeTypeChange = (type: 'apparel' | 'footwear' | 'one-size') => {
    setSizeType(type);
    if (type === 'apparel') {
      setSelectedSizes(['S', 'M', 'L', 'XL']);
    } else if (type === 'footwear') {
      setSelectedSizes(['EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44']);
    } else {
      setSelectedSizes(['One Size']);
    }
  };

  const handleToggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleAddCustomSize = () => {
    const trimmed = customSizeInput.trim();
    if (!trimmed) return;
    if (!selectedSizes.includes(trimmed)) {
      setSelectedSizes((prev) => [...prev, trimmed]);
    }
    setCustomSizeInput('');
  };

  const handleTogglePresetColor = (preset: ProductColor) => {
    setSelectedColors((prev) => {
      const exists = prev.some((c) => c.name.toLowerCase() === preset.name.toLowerCase());
      if (exists) {
        return prev.filter((c) => c.name.toLowerCase() !== preset.name.toLowerCase());
      }
      return [...prev, preset];
    });
  };

  const handleAddCustomColor = () => {
    const trimmedName = customColorName.trim();
    if (!trimmedName) return;
    const cleanHex = customColorHex.startsWith('#')
      ? customColorHex
      : `#${customColorHex}`;
    setSelectedColors((prev) => [
      ...prev.filter((c) => c.name.toLowerCase() !== trimmedName.toLowerCase()),
      { name: trimmedName, hex: cleanHex },
    ]);
    setCustomColorName('');
  };

  const handleRemoveColor = (nameToRemove: string) => {
    setSelectedColors((prev) => prev.filter((c) => c.name !== nameToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('Product name is required.');
      return;
    }

    const numPrice = Number(priceNgn);
    if (isNaN(numPrice) || numPrice < 100) {
      setFormError('Please enter a valid price in Naira (minimum ₦100).');
      return;
    }

    if (selectedSizes.length === 0) {
      setFormError('Please specify at least one size for the product.');
      return;
    }

    if (selectedColors.length === 0) {
      setFormError('Please select or add at least one color swatch.');
      return;
    }

    const numCompare = compareAtNgn ? Number(compareAtNgn) : undefined;
    const numStock = Number(stockCount) || 15;

    const inputPayload: CreateProductInput = {
      name: cleanName,
      brand: brand.trim() || 'Blaze Atelier',
      department,
      category: category.trim() || 'Apparel',
      sizeType,
      sizes: selectedSizes,
      colors: selectedColors,
      priceNgn: Math.round(numPrice),
      compareAtNgn: numCompare && numCompare > numPrice ? Math.round(numCompare) : undefined,
      inStock,
      stockCount: Math.round(numStock),
      description:
        description.trim() ||
        `${cleanName} expertly designed by ${brand} for the Blaze modern collection.`,
      fitNote:
        fitNote.trim() ||
        (sizeType === 'footwear'
          ? 'Fits true to EU size standard.'
          : 'True to size with modern editorial silhouette.'),
      imageUrl: imageUrl.trim() || undefined,
      tag: tag || undefined,
    };

    setSubmitting(true);
    try {
      const created = await createProduct(inputPayload);
      showToast(`Success: Published "${created.name}" to Blaze catalog!`);
      // Reset form
      setName('');
      setDescription('');
      setFitNote('');
      setImageUrl('');
      setPriceNgn('45000');
      setCompareAtNgn('');
      setActiveTab('inventory');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish product to Firestore.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockToggle = async (product: Product) => {
    setStockUpdatingId(product.id);
    try {
      await toggleStock(product.id, !product.inStock);
    } catch (err) {
      console.error('Error toggling stock:', err);
    } finally {
      setStockUpdatingId(null);
    }
  };

  // Filtered inventory list
  const filteredInventory = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !invSearch.trim() ||
        p.name.toLowerCase().includes(invSearch.toLowerCase()) ||
        p.brand.toLowerCase().includes(invSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(invSearch.toLowerCase());

      const matchesDept = invDept === 'All' || p.department === invDept;

      const matchesStock =
        invStockFilter === 'all' ||
        (invStockFilter === 'in_stock' && p.inStock) ||
        (invStockFilter === 'out_of_stock' && !p.inStock);

      return matchesSearch && matchesDept && matchesStock;
    });
  }, [products, invSearch, invDept, invStockFilter]);

  if (!adminOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Blaze Admin Studio"
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={() => setAdminOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[#FAFAFA] h-full flex flex-col shadow-2xl border-l border-black/15 overflow-hidden text-[#111113]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#111113] text-white flex items-center justify-between gap-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FF4D1C] flex items-center justify-center text-white shrink-0 shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold tracking-tight">
                  Blaze Admin Studio
                </h2>
                <span className="text-[10px] font-mono uppercase bg-[#FF4D1C]/20 text-[#FF8566] px-1.5 py-0.5 rounded border border-[#FF4D1C]/30">
                  Secret Portal
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Authoritative Firestore Catalog &amp; Inventory Management
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminOpen(false)}
            aria-label="Close admin studio"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Guard Check */}
        {!user ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-[#FF4D1C]/10 text-[#FF4D1C] flex items-center justify-center">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="max-w-md space-y-2">
              <h3 className="font-display text-xl font-bold text-[#111113]">
                Admin Authentication Required
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed">
                This secret portal is reserved for store administrators. Sign in
                with the assigned Google account{' '}
                <strong className="text-[#111113] font-mono font-medium">
                  {ADMIN_EMAILS[0]}
                </strong>{' '}
                to insert new products and toggle stock across the live store.
              </p>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signIn()}
              className="h-11 px-6 bg-[#111113] hover:bg-[#FF4D1C] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer shadow-md disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {authBusy ? 'Connecting Google...' : 'Sign In with Google'}
              </span>
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="max-w-md space-y-2">
              <h3 className="font-display text-xl font-bold text-[#111113]">
                Access Restricted
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed">
                You are currently signed in as{' '}
                <span className="font-mono font-medium text-[#111113]">
                  {user.email}
                </span>
                . Only{' '}
                <strong className="text-[#FF4D1C] font-mono">
                  {ADMIN_EMAILS[0]}
                </strong>{' '}
                has permissions to publish catalog updates and modify inventory.
              </p>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signOut()}
              className="h-10 px-5 bg-[#111113] hover:bg-black/80 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Switch Google Account</span>
            </button>
          </div>
        ) : (
          /* Authorized Admin View */
          <div className="flex-1 flex flex-col min-h-0 bg-white">
            {/* Tabs & Active Account Bar */}
            <div className="px-6 py-2.5 bg-[#F3F2EF] border-b border-black/10 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-medium text-[#111113]">
                  Signed in as <span className="font-mono">{user.email}</span>
                </span>
              </div>
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-black/10">
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'create'
                      ? 'bg-[#111113] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#111113]'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Insert New Item</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'inventory'
                      ? 'bg-[#111113] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#111113]'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Inventory ({products.length})</span>
                </button>
              </div>
            </div>

            {/* TAB 1: CREATE NEW PRODUCT */}
            {activeTab === 'create' ? (
              <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto p-6 space-y-6"
              >
                {formError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Section: Basic Identity */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    1. Product Identity
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-semibold text-[#111113]">
                        Product Name <span className="text-[#FF4D1C]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Atelier Oversized Cashmere Coat"
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] focus:ring-1 focus:ring-[#FF4D1C] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#111113]">
                        Brand Name
                      </label>
                      <input
                        type="text"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        placeholder="e.g. Blaze Atelier"
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] focus:ring-1 focus:ring-[#FF4D1C] outline-none"
                      />
                      {/* Brand quick picks */}
                      <div className="flex flex-wrap gap-1 pt-1">
                        {PRESET_BRANDS.slice(0, 5).map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setBrand(b)}
                            className="text-[10px] px-2 py-0.5 rounded bg-[#F3F2EF] hover:bg-black/10 text-[#52525B] transition-colors cursor-pointer"
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#111113]">
                        Category
                      </label>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder="e.g. Outerwear, Runners, Audio"
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] focus:ring-1 focus:ring-[#FF4D1C] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#111113]">
                        Department
                      </label>
                      <select
                        value={department}
                        onChange={(e) =>
                          setDepartment(
                            e.target.value as Exclude<Department, 'All'>
                          )
                        }
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none cursor-pointer"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#111113]">
                        Editorial Tag (Optional)
                      </label>
                      <select
                        value={tag}
                        onChange={(e) =>
                          setTag(
                            e.target.value as
                              | ''
                              | 'New Arrival'
                              | 'Limited Run'
                              | 'Best Seller'
                          )
                        }
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none cursor-pointer"
                      >
                        <option value="">None</option>
                        <option value="New Arrival">New Arrival</option>
                        <option value="Limited Run">Limited Run</option>
                        <option value="Best Seller">Best Seller</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section: Sizing & Colors */}
                <div className="space-y-4 pt-4 border-t border-black/10">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    2. Sizing &amp; Swatches
                  </h4>

                  {/* Size Type Buttons */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#111113]">
                      Size Category
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSizeTypeChange('apparel')}
                        className={`h-9 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          sizeType === 'apparel'
                            ? 'bg-[#111113] text-white border-[#111113]'
                            : 'bg-white text-[#52525B] border-black/15 hover:border-black/30'
                        }`}
                      >
                        Apparel (XS - XXL)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSizeTypeChange('footwear')}
                        className={`h-9 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          sizeType === 'footwear'
                            ? 'bg-[#111113] text-white border-[#111113]'
                            : 'bg-white text-[#52525B] border-black/15 hover:border-black/30'
                        }`}
                      >
                        Footwear (EU 38 - 46)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSizeTypeChange('one-size')}
                        className={`h-9 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          sizeType === 'one-size'
                            ? 'bg-[#111113] text-white border-[#111113]'
                            : 'bg-white text-[#52525B] border-black/15 hover:border-black/30'
                        }`}
                      >
                        One Size / Accessory
                      </button>
                    </div>
                  </div>

                  {/* Sizes Chips & Custom Adder */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#111113]">
                        Available Sizes ({selectedSizes.length} selected)
                      </label>
                      <span className="text-[11px] text-[#52525B]">
                        Click to toggle or add custom below
                      </span>
                    </div>

                    {/* Preset toggles */}
                    <div className="flex flex-wrap gap-1.5">
                      {sizeType === 'apparel' &&
                        ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleToggleSize(s)}
                            className={`px-3 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                              selectedSizes.includes(s)
                                ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-semibold'
                                : 'bg-[#FAFAFA] text-[#52525B] border-black/15 hover:border-black/30'
                            }`}
                          >
                            {s}
                          </button>
                        ))}

                      {sizeType === 'footwear' &&
                        [
                          'EU 38',
                          'EU 39',
                          'EU 40',
                          'EU 41',
                          'EU 42',
                          'EU 43',
                          'EU 44',
                          'EU 45',
                          'EU 46',
                        ].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleToggleSize(s)}
                            className={`px-3 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                              selectedSizes.includes(s)
                                ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-semibold'
                                : 'bg-[#FAFAFA] text-[#52525B] border-black/15 hover:border-black/30'
                            }`}
                          >
                            {s}
                          </button>
                        ))}

                      {sizeType === 'one-size' && (
                        <button
                          type="button"
                          onClick={() => handleToggleSize('One Size')}
                          className={`px-3 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                            selectedSizes.includes('One Size')
                              ? 'bg-[#FF4D1C] text-white border-[#FF4D1C] font-semibold'
                              : 'bg-[#FAFAFA] text-[#52525B] border-black/15'
                          }`}
                        >
                          One Size
                        </button>
                      )}
                    </div>

                    {/* Custom size input */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={customSizeInput}
                        onChange={(e) => setCustomSizeInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomSize();
                          }
                        }}
                        placeholder="Add custom size (e.g. 32/34, 100ml, XL Tall)..."
                        className="flex-1 h-9 px-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomSize}
                        className="h-9 px-3 text-xs font-semibold bg-[#111113] hover:bg-[#FF4D1C] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        + Add Size
                      </button>
                    </div>

                    {/* Active size list with deletion */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedSizes.map((sz) => (
                        <span
                          key={sz}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#111113] text-white rounded-md font-mono"
                        >
                          <span>{sz}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleSize(sz)}
                            className="text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Colors */}
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-semibold text-[#111113]">
                      Colors &amp; Swatches ({selectedColors.length} selected)
                    </label>

                    {/* Preset color swatches */}
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.map((preset) => {
                        const isSelected = selectedColors.some(
                          (c) => c.name.toLowerCase() === preset.name.toLowerCase()
                        );
                        return (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => handleTogglePresetColor(preset)}
                            className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-black/5 border-[#FF4D1C] text-[#111113] font-semibold'
                                : 'bg-white border-black/15 text-[#52525B] hover:border-black/30'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                              style={{ backgroundColor: preset.hex }}
                            />
                            <span>{preset.name}</span>
                            {isSelected && (
                              <Check className="w-3 h-3 text-[#FF4D1C]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom color adder */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="color"
                        value={customColorHex}
                        onChange={(e) => setCustomColorHex(e.target.value)}
                        className="w-9 h-9 p-0.5 bg-transparent border border-black/15 rounded-lg cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={customColorName}
                        onChange={(e) => setCustomColorName(e.target.value)}
                        placeholder="Custom color label (e.g. Burnt Umber, Sahara)..."
                        className="flex-1 h-9 px-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomColor}
                        className="h-9 px-3 text-xs font-semibold bg-[#111113] hover:bg-[#FF4D1C] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        + Add Swatch
                      </button>
                    </div>

                    {/* Selected colors chips */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedColors.map((c) => (
                        <span
                          key={c.name}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-white border border-black/15 rounded-md text-[#111113]"
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveColor(c.name)}
                            className="text-[#52525B] hover:text-red-600 cursor-pointer ml-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section: Pricing & Stock */}
                <div className="space-y-4 pt-4 border-t border-black/10">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    3. Pricing &amp; Stock Availability
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111113]">
                          Retail Price (₦) <span className="text-[#FF4D1C]">*</span>
                        </label>
                        <span className="font-mono-tabular text-xs font-bold text-[#FF4D1C]">
                          {formatNaira(Number(priceNgn) || 0)}
                        </span>
                      </div>
                      <input
                        type="number"
                        required
                        min="100"
                        step="500"
                        value={priceNgn}
                        onChange={(e) => setPriceNgn(e.target.value)}
                        placeholder="45000"
                        className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111113]">
                          Compare-at Was Price (₦)
                        </label>
                        {compareAtNgn && (
                          <span className="font-mono-tabular text-xs text-[#52525B] line-through">
                            {formatNaira(Number(compareAtNgn) || 0)}
                          </span>
                        )}
                      </div>
                      <input
                        type="number"
                        min="100"
                        step="500"
                        value={compareAtNgn}
                        onChange={(e) => setCompareAtNgn(e.target.value)}
                        placeholder="Optional was-price (e.g. 60000)"
                        className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#111113]">
                        Available Stock Count
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={stockCount}
                        onChange={(e) => setStockCount(e.target.value)}
                        placeholder="20"
                        className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#111113]">
                        Stock Status
                      </label>
                      <button
                        type="button"
                        onClick={() => setInStock(!inStock)}
                        className={`w-full h-10 px-4 rounded-lg border font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          inStock
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-red-50 border-red-300 text-red-800'
                        }`}
                      >
                        <span>
                          {inStock ? 'In Stock (Available for Purchase)' : 'Out of Stock (Disabled)'}
                        </span>
                        {inStock ? (
                          <ToggleRight className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-red-600" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section: Imagery */}
                <div className="space-y-4 pt-4 border-t border-black/10">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                      4. Editorial Imagery
                    </h4>
                    <span className="text-[11px] text-[#52525B]">
                      Paste a URL or choose a high-res preset
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/photo-..."
                        className="flex-1 h-10 px-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none font-mono"
                      />
                      {imageUrl && (
                        <button
                          type="button"
                          onClick={() => setImageUrl('')}
                          className="h-10 px-2.5 text-xs text-[#52525B] hover:text-red-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {/* Presets Grid */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-[#52525B]">
                        1-Click Curated Presets:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {CURATED_IMAGE_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setImageUrl(preset.url)}
                            className={`p-2 text-left rounded-lg border text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                              imageUrl === preset.url
                                ? 'border-[#FF4D1C] bg-[#FF4D1C]/5 font-semibold text-[#111113]'
                                : 'border-black/10 bg-white hover:border-black/25 text-[#52525B]'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt=""
                              className="w-8 h-8 rounded object-cover shrink-0"
                            />
                            <span className="truncate text-[11px]">
                              {preset.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Preview Thumbnail */}
                    {imageUrl && (
                      <div className="mt-2 p-3 bg-[#F3F2EF] rounded-lg flex items-center gap-3">
                        <img
                          src={imageUrl}
                          alt="Product preview"
                          className="w-16 h-16 rounded-md object-cover border border-black/10 shrink-0"
                        />
                        <div className="text-xs">
                          <p className="font-semibold text-[#111113]">
                            Image Preview
                          </p>
                          <p className="text-[#52525B] truncate max-w-xs text-[11px]">
                            {imageUrl}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section: Description & Fit Notes */}
                <div className="space-y-4 pt-4 border-t border-black/10">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                    5. Editorial Story &amp; Fit Guide
                  </h4>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#111113]">
                      Product Description
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Crafted with premium Italian wool blend, styled with relaxed shoulders and tonal horn buttons..."
                      className="w-full p-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none resize-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#111113]">
                      Fit &amp; Sizing Guidance
                    </label>
                    <input
                      type="text"
                      value={fitNote}
                      onChange={(e) => setFitNote(e.target.value)}
                      placeholder="e.g. Modern relaxed cut. Model is 6'1 wearing size Large."
                      className="w-full h-10 px-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                    />
                  </div>
                </div>

                {/* Submit Bar */}
                <div className="pt-4 border-t border-black/10">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-12 bg-[#111113] hover:bg-[#FF4D1C] text-white text-sm font-bold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Publishing to Firestore...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-[#FF4D1C]" />
                        <span>Publish Product to Blaze Store</span>
                      </>
                    )}
                  </button>
                  <p className="text-center text-[11px] text-[#52525B] mt-2">
                    Item will immediately appear in the storefront catalog,
                    department filters, and quick-add bag.
                  </p>
                </div>
              </form>
            ) : (
              /* TAB 2: INVENTORY & STOCK MANAGEMENT */
              <div className="flex-1 flex flex-col min-h-0 p-6 space-y-4">
                {/* Search & Filter Controls */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <div className="relative flex-1 w-full">
                      <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={invSearch}
                        onChange={(e) => setInvSearch(e.target.value)}
                        placeholder="Search product inventory by name or brand..."
                        className="w-full h-10 pl-9 pr-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <select
                        value={invDept}
                        onChange={(e) =>
                          setInvDept(e.target.value as Department)
                        }
                        className="h-10 px-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none cursor-pointer"
                      >
                        <option value="All">All Departments</option>
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>

                      <select
                        value={invStockFilter}
                        onChange={(e) =>
                          setInvStockFilter(
                            e.target.value as 'all' | 'in_stock' | 'out_of_stock'
                          )
                        }
                        className="h-10 px-3 text-xs bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:border-[#FF4D1C] outline-none cursor-pointer"
                      >
                        <option value="all">All Statuses</option>
                        <option value="in_stock">In Stock Only</option>
                        <option value="out_of_stock">Out of Stock</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#52525B]">
                    <span>
                      Showing {filteredInventory.length} of {products.length} items
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('create')}
                      className="text-[#FF4D1C] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Insert New Item</span>
                    </button>
                  </div>
                </div>

                {/* Items List */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {filteredInventory.length === 0 ? (
                    <div className="p-8 text-center bg-[#FAFAFA] rounded-xl border border-black/10 space-y-2">
                      <Package className="w-8 h-8 mx-auto text-[#52525B]" />
                      <p className="text-sm font-semibold text-[#111113]">
                        No products match your filter
                      </p>
                      <p className="text-xs text-[#52525B]">
                        Try clearing search terms or insert a new product.
                      </p>
                    </div>
                  ) : (
                    filteredInventory.map((item) => {
                      const isUpdating = stockUpdatingId === item.id;
                      const isFirestore = item.id.startsWith('prod_');

                      return (
                        <div
                          key={item.id}
                          className="p-4 bg-white border border-black/10 rounded-xl hover:border-black/25 transition-colors flex items-center justify-between gap-4 shadow-2xs"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            {/* Visual preview */}
                            <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#FAFAFA] border border-black/10 shrink-0 relative">
                              <ProductVisual
                                name={item.name}
                                brand={item.brand}
                                imageUrl={item.imageUrl}
                                visualVariant={item.visualVariant}
                              />
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-semibold text-[#52525B] truncate">
                                  {item.brand} · {item.department}
                                </span>
                                {isFirestore && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">
                                    Admin Added
                                  </span>
                                )}
                              </div>
                              <h5 className="text-sm font-bold text-[#111113] truncate">
                                {item.name}
                              </h5>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono-tabular font-semibold text-[#111113]">
                                  {formatNaira(item.priceNgn)}
                                </span>
                                <span className="text-[#52525B] text-[11px]">
                                  Sizes: {item.sizes.slice(0, 4).join(', ')}
                                  {item.sizes.length > 4 ? '...' : ''}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Stock Toggle */}
                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                                item.inStock
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {item.inStock ? 'In Stock' : 'Out of Stock'}
                            </span>

                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleStockToggle(item)}
                              title={
                                item.inStock
                                  ? 'Click to mark Out of Stock'
                                  : 'Click to mark In Stock'
                              }
                              className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                                item.inStock
                                  ? 'bg-[#FAFAFA] hover:bg-red-50 text-[#111113] hover:text-red-700 border-black/15 hover:border-red-300'
                                  : 'bg-[#111113] hover:bg-emerald-700 text-white border-[#111113]'
                              } disabled:opacity-50`}
                            >
                              {isUpdating ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : item.inStock ? (
                                <>
                                  <ToggleRight className="w-4 h-4 text-emerald-600" />
                                  <span>Disable</span>
                                </>
                              ) : (
                                <>
                                  <ToggleLeft className="w-4 h-4" />
                                  <span>Enable</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
