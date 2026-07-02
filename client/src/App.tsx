import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ShoppingCart,
  User,
  Menu,
  ChevronRight,
  ChevronLeft,
  Smartphone,
  Wifi,
  Package,
  CheckCircle2,
  AlertCircle,
  X,
  CreditCard,
  History,
  Info,
  HelpCircle,
  TrendingUp,
  Award,
  Zap,
  FileText
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Utils ---
const getProviderFromNumber = (number: string): string => {
  if (number.length < 4) return '';
  const prefix4 = number.substring(0, 4);
  const prefix5 = number.substring(0, 5);

  const prefixes = {
    BYU: ['08515', '08516', '08517', '08518'],
    TELKOMSEL: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'],
    INDOSAT: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'],
    AXIATA: ['0817', '0818', '0819', '0859', '0877', '0878'],
    TRI: ['0895', '0896', '0897', '0898', '0899'],
  };

  // Check 5 digits first for specific providers like BYU
  if (number.length >= 5) {
    for (const [provider, list] of Object.entries(prefixes)) {
      if (list.some(p => p.length === 5) && list.includes(prefix5)) return provider;
    }
  }

  // Fallback to 4 digits for standard providers
  for (const [provider, list] of Object.entries(prefixes)) {
    if (list.includes(prefix4)) return provider;
  }

  return '';
};

const getProviderLogo = (provider: string) => {
  const logos: Record<string, string> = {
    TELKOMSEL: 'https://assets.telkomsel.com/public/logo-telkomsel.png',
    INDOSAT: 'https://ioh.co.id/_nuxt/logo-ioh.BliL6vXr.svg',
    AXIATA: 'https://www.axiata.com/media/nzxnadzi/agb-logo-vertical.svg',
    TRI: 'https://bima.tri.co.id/assets/img/logo-bima-web.png',
    BYU: 'https://iconlogovector.com/uploads/images/2024/07/lg-6688760b229ff-by-U.webp'
  };
  return logos[provider] || '';
};

// --- Types ---
interface Category {
  id: string;
  name: string;
}

interface Product {
  title: string;
  description: string;
  details?: string[];
  terms?: string;
  productInfo: {
    price: string;
    destination?: string;
    activePeriod?: string;
  };
  orderParameters: {
    productCode: string;
    referenceCode?: string;
    menuId: string;
  };
}

// --- Components ---

const Header = ({ onCheckStatusClick, onDocsClick }: { onCheckStatusClick: () => void, onDocsClick: () => void }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  return (
    <header className="sticky top-0 z-50 bg-[#0d0d0d]/95 backdrop-blur-md border-b border-white/10 px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => window.location.href = '/'}>
          <span className="text-xl font-bold text-white tracking-tighter">COCO<span className="text-[#00FF00]">GO</span></span>
        </div>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-4 ml-auto">
          <button onClick={onDocsClick} className="text-sm font-medium text-white/60 hover:text-white transition-colors flex items-center gap-1.5">
            <FileText className="w-4 h-4" /> API Docs
          </button>
          <button onClick={onCheckStatusClick} className="flex items-center gap-2 bg-white/5 border border-white/10 hover:border-[#00FF00]/50 text-white font-bold px-4 py-2 rounded-full text-sm transition-all">
            <ShoppingCart className="w-4 h-4" /> Cek Pesanan
          </button>
        </div>

        {/* Mobile: hamburger */}
        <div className="flex md:hidden items-center gap-3 ml-auto">
          <button onClick={onCheckStatusClick} className="flex items-center gap-1.5 bg-[#00FF00]/10 border border-[#00FF00]/30 text-[#00FF00] font-bold px-3 py-1.5 rounded-full text-xs transition-all">
            <ShoppingCart className="w-3.5 h-3.5" /> Cek Pesanan
          </button>
          <button onClick={() => setMobileMenuOpen(v => !v)} className="p-2 text-white/60 hover:text-white transition-colors">
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 mt-3 pt-3 pb-2 px-4 flex flex-col gap-3">
          <button onClick={() => { onDocsClick(); setMobileMenuOpen(false); }} className="flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors py-2">
            <FileText className="w-4 h-4" /> Dokumentasi API
          </button>
        </div>
      )}
    </header>
  );
};

type InfoPageType = 'tentang' | 'syarat' | 'privasi' | 'faq' | 'kontak';

const Footer = ({ onNavigate }: { onNavigate: (page: InfoPageType) => void }) => (
  <footer className="bg-[#090909] border-top border-white/10 pt-16 pb-8 px-4">
    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold text-white tracking-tighter">COCO<span className="text-[#00FF00]">GO</span></span>
        </div>
        <p className="text-sm text-white/40 leading-relaxed">
          COCOGO adalah layanan untuk menyediakan kode pembayaran untuk produk pascabayar dengan sistem otomatis 24 jam yang cepat dan terpercaya di Indonesia.
        </p>
        <div className="flex items-center gap-4">
          {['Instagram', 'Twitter', 'Facebook', 'Discord'].map((social) => (
            <div key={social} className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-[#00FF00] hover:border-[#00FF00] cursor-pointer transition-all">
              <span className="sr-only">{social}</span>
              {social[0]}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-white font-bold mb-6">Menu</h4>
        <ul className="space-y-4 text-sm text-white/40">
          {([
            { label: 'Tentang Kami', page: 'tentang' },
            { label: 'Syarat & Ketentuan', page: 'syarat' },
            { label: 'Kebijakan Privasi', page: 'privasi' },
            { label: 'FAQ', page: 'faq' },
            { label: 'Kontak Kami', page: 'kontak' },
          ] as { label: string; page: InfoPageType }[]).map(item => (
            <li key={item.page} onClick={() => onNavigate(item.page)} className="hover:text-white transition-colors cursor-pointer">{item.label}</li>
          ))}
        </ul>
      </div>

    </div>
    <div className="max-w-7xl mx-auto pt-8 border-t border-white/5 text-center text-xs text-white/20">
      &copy; 2026 COCOGO. All rights reserved.
    </div>
  </footer>
);

export default function App() {
  // URL Search Params for initial state
  const getInitialParams = () => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return {
        code: params.get('paymentCode') || '',
        prov: params.get('provider') || ''
      };
    }
    return { code: '', prov: '' };
  };

  const initialParams = getInitialParams();

  const [currentView, setCurrentView] = useState<'home' | 'status' | 'docs' | InfoPageType>(initialParams.code ? 'status' : 'home');
  const [statusPaymentCode, setStatusPaymentCode] = useState(initialParams.code);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCheckModal, setShowCheckModal] = useState(false);
  const [checkCode, setCheckCode] = useState('');
  const [checkProvider, setCheckProvider] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const [phoneNumber, setPhoneNumber] = useState('');
  const [provider, setProvider] = useState(initialParams.prov);
  const [submitted, setSubmitted] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [productsError, setProductsError] = useState('');
  const [productsLoading, setProductsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [productSort, setProductSort] = useState<'default' | 'asc' | 'desc'>('default');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderResult, setOrderResult] = useState<any>(null);
  
  // Track if it's the first category auto-select (to skip initial fetchProducts)
  const isFirstCategorySelect = useRef(true);

  // Helper: parse price string to number
  const parsePrice = (price: string) => {
    const num = price.replace(/[^0-9]/g, '');
    return num ? parseInt(num, 10) : 0;
  };

  // Derived: filtered + sorted products
  const filteredProducts = products
    .filter(p => p.title.toLowerCase().includes(productSearch.toLowerCase()))
    .sort((a, b) => {
      if (productSort === 'asc') return parsePrice(a.productInfo.price) - parsePrice(b.productInfo.price);
      if (productSort === 'desc') return parsePrice(b.productInfo.price) - parsePrice(a.productInfo.price);
      return 0;
    });

  // Detect provider on every keystroke (visual feedback only)
  useEffect(() => {
    const prov = getProviderFromNumber(phoneNumber);
    setProvider(prov);
    // Reset if number changes after submit
    if (submitted) {
      setSubmitted(false);
      setCategories([]);
      setSelectedCategory('');
      setProducts([]);
      setSelectedProduct(null);
      setError('');
    }
  }, [phoneNumber]);


  // Fetch products when category changes
  const fetchProducts = async (categoryId: string) => {
    if (!categoryId || !submitted) return;
    setProductsLoading(true);
    setProductsError('');
    setProducts([]);
    setSelectedProduct(null);
    try {
      const res = await axios.get(`/api/products-categories?provider=${provider}&phoneNumber=${phoneNumber}&categoryId=${categoryId}`);
      if (res.data.success) {
        const prods: Product[] = res.data.data.products.items;
        setProducts(prods);
        if (prods.length === 0) setProductsError('Tidak ada produk tersedia untuk kategori ini.');
      } else {
        setProductsError(res.data.message || 'Gagal memuat produk.');
      }
    } catch (err: any) {
      setProductsError(err.response?.data?.message || 'Gagal terhubung ke server.');
    } finally {
      setProductsLoading(false);
    }
  };

  // Fetch products when category selection changes (skip initial auto-select)
  useEffect(() => {
    if (selectedCategory && submitted) {
      // Skip the first auto-select from fetchCategories
      if (isFirstCategorySelect.current) {
        isFirstCategorySelect.current = false;
        return;
      }
      // Only fetch products when user manually changes category
      fetchProducts(selectedCategory);
    }
  }, [selectedCategory, submitted]);

  const fetchCategories = async (prov: string, phone: string) => {
    setLoading(true);
    setError('');
    setCategories([]);
    setProducts([]);
    setSelectedCategory('');
    setSelectedProduct(null);
    isFirstCategorySelect.current = true; // Mark for first category select
    try {
      const res = await axios.get(`/api/products-categories?provider=${prov}&phoneNumber=${phone}&categoryId=${selectedCategory}`);
      if (res.data.success) {
        const categories = res.data.data.categories.items;
        const products = res.data.data.products?.items || []; // Get products from initial response
        
        setCategories(categories);
        setProducts(products); // Set products directly from initial fetch
        
        if (categories.length > 0) {
          setSelectedCategory(categories[0].id);
          if (products.length === 0) {
            setProductsError('Tidak ada produk tersedia untuk kategori ini.');
          }
        } else {
          setError('Tidak ada kategori tersedia untuk nomor ini.');
        }
      } else {
        setError(res.data.message || 'Gagal memuat kategori.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPhone = () => {
    if (!provider || phoneNumber.length < 10) return;
    setSubmitted(true);
    fetchCategories(provider, phoneNumber);
  };

  const handleOrderClick = () => {
    if (!selectedProduct) return;
    setShowConfirmModal(true);
  };

  const confirmOrder = async () => {
    if (!selectedProduct) return;
    setLoading(true);
    try {
      const payload = {
        provider,
        phoneNumber,
        productCode: selectedProduct.orderParameters.productCode,
        categoryId: selectedCategory,
        referenceCode: selectedProduct.orderParameters.referenceCode || `WEB-${Date.now()}`
      };

      const res = await axios.post('/api/orders', payload);
      if (res.data.success) {
        setShowConfirmModal(false);
        const pCode = res.data.data.paymentCode;
        setStatusPaymentCode(pCode);
        setCurrentView('status');
        window.history.pushState({}, '', `?paymentCode=${pCode}&provider=${provider}`);
      } else {
        setError(res.data.message || 'Gagal membuat pesanan');
        setShowConfirmModal(false);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal tersambung ke server');
      setShowConfirmModal(false);
    } finally {
      setLoading(false);
    }
  };

  // ----- Status View Component -----
  const StatusView = () => {
    const [statusData, setStatusData] = useState<any>(null);
    const [statusLoading, setStatusLoading] = useState(true);
    const [statusError, setStatusError] = useState('');
    const [imageError, setImageError] = useState(false);

    const fetchStatus = async () => {
      setStatusLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (provider) queryParams.set('referer', provider.toLowerCase());

        const res = await axios.get(`/api/orders/${statusPaymentCode}?${queryParams}`);
        if (res.data.success) {
          setStatusData(res.data.data);
        } else {
          setStatusError(res.data.message || 'Gagal memuat status pesanan');
        }
      } catch (err: any) {
        setStatusError(err.response?.data?.message || 'Gagal mengambil status');
      } finally {
        setStatusLoading(false);
      }
    };

    useEffect(() => {
      if (statusPaymentCode) fetchStatus();
    }, [statusPaymentCode]);

    return (
      <main className="max-w-2xl mx-auto px-4 py-8 sm:py-16">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-10 space-y-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-6">
            <h2 className="text-2xl font-black italic uppercase tracking-tighter">Status <span className="text-[#00FF00]">Pesanan</span></h2>
            <button
              onClick={() => {
                setCurrentView('home');
                window.history.pushState({}, '', window.location.pathname);
              }}
              className="text-xs uppercase tracking-widest font-bold text-white/40 hover:text-white transition-colors flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" /> Kembali
            </button>
          </div>

          {statusLoading ? (
            <div className="text-center py-12">
              <span className="w-8 h-8 border-4 border-white/10 border-t-[#00FF00] rounded-full animate-spin inline-block mb-4" />
              <p className="text-xs text-white/40 uppercase tracking-widest font-bold">Memuat Detail...</p>
            </div>
          ) : statusError ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <div>
                <p className="font-bold">{statusError}</p>
                <p className="text-xs text-white/40 mt-1">Kode Pesanan: <span className="font-mono">{statusPaymentCode}</span></p>
              </div>
            </div>
          ) : statusData && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl flex flex-col items-center gap-4">
                <div className="w-full text-center">
                  <p className="text-[10px] font-black text-black/40 uppercase tracking-widest mb-1">Barcode Untuk Bayar</p>
                  <div className="mx-auto flex items-center justify-center rounded-xl p-2 w-auto h-auto overflow-hidden relative">
                    {!imageError ? (
                      <img
                        src={`/api/barcode/${statusData.paymentCode || statusPaymentCode}`}
                        alt="Barcode"
                        className="w-full h-full"
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <Zap className="w-12 h-12 text-[#00FF00] absolute" />
                    )}
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-[8px] font-bold text-black/60 uppercase tracking-[0.2em] mb-1">Kode Pembayaran / Referensi</p>
                  <p className="text-2xl font-black text-black tracking-tight font-mono">{statusData.paymentCode || statusPaymentCode}</p>
                </div>
              </div>

              <div className="space-y-3 bg-black/40 p-5 rounded-2xl border border-white/5">
                <div className="flex justify-between text-xs py-3 border-b border-white/5">
                  <span className="text-white/40">Status</span>
                  <span className={cn(
                    "font-bold uppercase tracking-widest text-[10px] px-2 py-1 rounded",
                    statusData.status?.toLowerCase() === 'open' || statusData.status?.toLowerCase() === 'pending' ? "bg-orange-500/20 text-orange-400" :
                      statusData.status?.toLowerCase() === 'success' || statusData.status?.toLowerCase() === 'settlement' ? "bg-green-500/20 text-green-400" :
                        "bg-white/10 text-white"
                  )}>
                    {statusData.status || 'Memproses'}
                  </span>
                </div>
                <div className="flex justify-between text-xs py-3 border-b border-white/5">
                  <span className="text-white/40">Produk</span>
                  <span className="font-bold text-right">{statusData.productName || '-'}</span>
                </div>
                <div className="flex justify-between text-xs py-3 border-b border-white/5">
                  <span className="text-white/40">Tujuan</span>
                  <span className="font-mono">{statusData.destination || '-'}</span>
                </div>
                <div className="flex justify-between text-xs py-3">
                  <span className="text-white/40">Total Tagihan</span>
                  <span className="text-lg font-black text-[#00FF00] tracking-tight">{statusData.price || '-'}</span>
                </div>
              </div>

              <button
                onClick={fetchStatus}
                disabled={statusLoading}
                className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-white/10 disabled:opacity-75 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {statusLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Memperbarui...
                  </>
                ) : (
                  <>
                    Refresh Status <History className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </main>
    );
  };

  // ----- API Docs View Component -----
  const ApiDocsView = () => (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-16 space-y-10">
      <div className="space-y-4">
        <button
          onClick={() => { setCurrentView('home'); window.history.pushState({}, '', window.location.pathname); }}
          className="flex items-center gap-2 text-xs text-white/40 hover:text-white transition-colors mb-2"
        >
          <ChevronLeft className="w-4 h-4" /> Kembali ke Beranda
        </button>
        <h2 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter">API <span className="text-[#00FF00]">Documentation</span></h2>
        <p className="text-sm text-white/50 leading-relaxed max-w-2xl">
          Integrasikan layanan kode pembayaran pulsa &amp; kuota pascabayar COCOGO langsung ke dalam sistem <strong className="text-white/70">PPOB</strong> atau aplikasi Anda menggunakan REST API berikut.
        </p>
        <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Base URL</span>
          <code className="text-sm font-mono text-[#00FF00]">https://cocogo.store</code>
        </div>
      </div>

      <div className="space-y-6">
        {[
          {
            method: 'GET', path: '/api/products-categories',
            desc: 'Mengambil kategori dan daftar produk pascabayar sekaligus untuk nomor tujuan tertentu.',
            params: [
              { name: 'provider', req: true, desc: 'TELKOMSEL, INDOSAT, AXIATA, TRI, BYU' },
              { name: 'phoneNumber', req: true, desc: 'Nomor tujuan pelanggan (cth: 082350...)' },
              { name: 'categoryId', req: false, desc: 'ID kategori (jika ingin filter produk per kategori)' }
            ],
            res: `{\n  "success": true,\n  "data": {\n    "categories": { "items": [ { "id": "abc123", "name": "Paket Data" } ] },\n    "products": { "items": [ { "title": "Kuota 3GB", "productInfo": { "price": "Rp. 15.000" } } ] }\n  }\n}`
          },
          {
            method: 'POST', path: '/api/orders',
            desc: 'Membuat pesanan baru dan menghasilkan kode pembayaran (payment code) beserta QR barcode.',
            body: [
              { name: 'provider', req: true, desc: 'Provider operator (cth: TELKOMSEL)' },
              { name: 'phoneNumber', req: true, desc: 'Nomor tujuan pelanggan' },
              { name: 'productCode', req: true, desc: 'Kode produk dari endpoint products-categories' },
              { name: 'referenceCode', req: false, desc: 'Kode referensi unik sistem Anda (auto-generate jika kosong)' }
            ],
            res: `{\n  "success": true,\n  "data": {\n    "paymentCode": "203753365",\n    "barcodeUrl": "/api/barcode/203753365",\n    "productName": "Kuota 3GB",\n    "destination": "6282350273333",\n    "price": "Rp. 15.000",\n    "status": "open"\n  }\n}`
          },
          {
            method: 'GET', path: '/api/orders/:paymentCode',
            desc: 'Mengecek status pembayaran dari sebuah pesanan menggunakan payment code.',
            params: [
              { name: 'referer', req: true, desc: 'Provider dalam huruf kecil (cth: telkomsel)' }
            ],
            res: `{\n  "success": true,\n  "data": {\n    "paymentCode": "203753365",\n    "status": "success",\n    "price": "Rp. 15.000",\n    "productName": "Kuota 3GB"\n  }\n}`
          },
          {
            method: 'GET', path: '/api/barcode/:paymentCode',
            desc: 'Mengambil gambar QR barcode untuk kode pembayaran tertentu (format PNG).',
            params: [],
            res: `[Binary PNG image]`
          }
        ].map(api => (
          <div key={api.path} className="bg-white/5 border border-white/10 rounded-2xl sm:rounded-3xl overflow-hidden">
            <div className="bg-black/30 px-4 sm:px-6 py-4 border-b border-white/10 flex flex-wrap items-center gap-3">
              <span className={cn(
                "px-2.5 py-1 rounded text-xs font-black uppercase tracking-widest shrink-0",
                api.method === 'GET' ? "bg-blue-500/20 text-blue-400" : "bg-green-500/20 text-green-400"
              )}>{api.method}</span>
              <code className="font-mono text-sm font-bold text-white/90 break-all">{api.path}</code>
            </div>
            <div className="p-4 sm:p-6 space-y-5">
              <p className="text-sm text-white/60">{api.desc}</p>

              {(api.params?.length > 0 || api.body) && (
                <div className="space-y-3">
                  <h5 className="text-[10px] uppercase font-black tracking-widest text-[#00FF00]">
                    {api.body ? 'Request Body (JSON)' : 'Query Parameters'}
                  </h5>
                  <div className="bg-black/40 rounded-xl overflow-hidden border border-white/5 divide-y divide-white/5">
                    {(api.params || api.body)?.map(p => (
                      <div key={p.name} className="p-3 flex flex-col gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <code className="font-mono text-white/80 text-xs">{p.name}</code>
                          {p.req ? (
                            <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 text-[8px] font-bold uppercase tracking-wider">Required</span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/40 text-[8px] font-bold uppercase tracking-wider">Optional</span>
                          )}
                        </div>
                        <p className="text-white/40 text-xs leading-relaxed">{p.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h5 className="text-[10px] uppercase font-black tracking-widest text-white/30">Response</h5>
                <pre className="bg-[#090909] text-[#00FF00]/80 p-4 rounded-xl text-xs font-mono border border-white/10 overflow-x-auto leading-relaxed">{api.res}</pre>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // ----- Info Pages Component -----
  const InfoPageView = ({ page, onBack }: { page: InfoPageType; onBack: () => void }) => {
    const [openFaqItem, setOpenFaqItem] = React.useState<number | null>(null);

    const pages: Record<InfoPageType, { title: string; subtitle: string; content: React.ReactNode }> = {
      tentang: {
        title: 'Tentang Kami',
        subtitle: 'Mengenal COCOGO lebih dekat',
        content: (
          <div className="space-y-6 text-white/60 text-sm leading-relaxed">
            <p>
              <strong className="text-white">COCOGO</strong> adalah platform digital yang menyediakan kode pembayaran (payment code) untuk produk pascabayar seperti pulsa dan kuota internet secara instan dan otomatis.
            </p>
            <p>
              Kami hadir untuk memenuhi kebutuhan siapa saja — individu maupun penyedia layanan PPOB (Payment Point Online Bank) — yang membutuhkan integrasi mudah, cepat, dan andal untuk transaksi tagihan pascabayar di Indonesia.
            </p>
            <p>
              Dengan infrastruktur yang stabil dan API terbuka, COCOGO memungkinkan pengembang dan pemilik bisnis untuk mengintegrasikan layanan pembayaran tagihan ke dalam aplikasi atau website mereka hanya dalam beberapa langkah.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              {[
                { label: 'Otomatis 24/7', desc: 'Proses kode pembayaran berjalan non-stop tanpa jeda.' },
                { label: 'API Terbuka', desc: 'Integrasi mudah untuk sistem PPOB atau aplikasi Anda.' },
                { label: 'Multi-Operator', desc: 'Mendukung Telkomsel, Indosat, Axiata, Tri, dan by.U.' },
              ].map((f, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-2">
                  <h4 className="font-bold text-white text-sm">{f.label}</h4>
                  <p className="text-xs text-white/40">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )
      },
      syarat: {
        title: 'Syarat & Ketentuan',
        subtitle: 'Harap baca dengan seksama sebelum menggunakan layanan',
        content: (
          <div className="space-y-5 text-white/60 text-sm leading-relaxed">
            {[
              { title: '1. Penerimaan Syarat', body: 'Dengan menggunakan layanan COCOGO, Anda menyetujui seluruh syarat dan ketentuan yang berlaku. Jika Anda tidak setuju, harap hentikan penggunaan layanan ini.' },
              { title: '2. Penggunaan Layanan', body: 'Layanan COCOGO hanya diperuntukkan untuk pembuatan kode pembayaran produk pascabayar yang sah. Pengguna dilarang menggunakan layanan untuk tujuan ilegal, penipuan, atau penyalahgunaan sistem.' },
              { title: '3. Akurasi Data', body: 'Pengguna bertanggung jawab penuh atas keakuratan nomor tujuan dan data yang dimasukkan. COCOGO tidak bertanggung jawab atas kerugian akibat kesalahan input data oleh pengguna.' },
              { title: '4. Ketersediaan Layanan', body: 'COCOGO berupaya menjaga ketersediaan layanan 24/7, namun tidak menjamin layanan bebas dari gangguan. Pemeliharaan berkala atau gangguan teknis dapat terjadi sewaktu-waktu.' },
              { title: '5. Perubahan Syarat', body: 'COCOGO berhak mengubah syarat dan ketentuan ini sewaktu-waktu. Perubahan akan diberitahukan melalui website. Penggunaan layanan setelah perubahan dianggap sebagai penerimaan syarat baru.' },
            ].map((s, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-2">
                <h4 className="font-bold text-white">{s.title}</h4>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        )
      },
      privasi: {
        title: 'Kebijakan Privasi',
        subtitle: 'Cara kami mengelola data Anda',
        content: (
          <div className="space-y-5 text-white/60 text-sm leading-relaxed">
            {[
              { title: 'Data yang Dikumpulkan', body: 'Kami mengumpulkan nomor telepon tujuan dan data transaksi yang Anda masukkan untuk memproses kode pembayaran. Kami tidak mengumpulkan data identitas pribadi tambahan tanpa persetujuan Anda.' },
              { title: 'Penggunaan Data', body: 'Data yang dikumpulkan digunakan semata-mata untuk keperluan pemrosesan transaksi, peningkatan layanan, dan pencegahan penipuan. Kami tidak menjual data Anda kepada pihak ketiga.' },
              { title: 'Keamanan Data', body: 'Kami menerapkan enkripsi dan protokol keamanan standar industri untuk melindungi data transaksi Anda dari akses tidak sah.' },
              { title: 'Penyimpanan Data', body: 'Data transaksi disimpan selama yang diperlukan untuk keperluan operasional dan audit. Anda dapat meminta penghapusan data dengan menghubungi tim kami.' },
              { title: 'Cookie', body: 'Website kami menggunakan cookie teknis untuk memastikan fungsionalitas layanan berjalan dengan baik. Tidak ada cookie pelacak pihak ketiga yang digunakan.' },
            ].map((s, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-2">
                <h4 className="font-bold text-white">{s.title}</h4>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        )
      },
      faq: {
        title: 'FAQ',
        subtitle: 'Pertanyaan yang sering diajukan',
        content: (
          <div className="space-y-3">
            {[
              { q: 'Apa itu COCOGO?', a: 'COCOGO adalah platform yang menyediakan kode pembayaran (payment code) secara instan untuk produk pascabayar seperti pulsa dan kuota internet.' },
              { q: 'Apa itu produk pascabayar?', a: 'Produk pascabayar adalah layanan seperti paket data, kuota, dan pulsa reguler yang dibayar setelah penggunaan atau melalui tagihan berkala.' },
              { q: 'Bagaimana cara mendapatkan kode pembayaran?', a: 'Masukkan nomor tujuan, pilih kategori dan produk yang diinginkan, lalu klik "DAPATKAN KODE PEMBAYARAN". Sistem akan otomatis membuat kode dan barcode QRIS dalam hitungan detik.' },
              { q: 'Apakah ada API untuk integrasi sistem PPOB?', a: 'Ya! COCOGO menyediakan REST API terbuka. Kunjungi halaman API Docs untuk panduan lengkap endpoint, parameter, dan contoh respons.' },
              { q: 'Provider apa saja yang didukung?', a: 'Saat ini kami mendukung Telkomsel, Indosat Ooredoo Hutchison, Axiata (XL), Tri (3), dan by.U.' },
              { q: 'Apakah transaksi aman?', a: 'Ya. Semua transaksi diproses melalui sistem berenkripsi. Data nomor tujuan Anda hanya digunakan untuk pemrosesan kode pembayaran.' },
              { q: 'Bagaimana jika kode pembayaran tidak berfungsi?', a: 'Pastikan kode dimasukkan dengan benar sebelum masa berlaku habis. Jika ada kendala, hubungi tim support kami melalui halaman Kontak Kami.' },
            ].map((item, idx) => (
              <div key={idx} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                <div
                  className="p-5 cursor-pointer flex justify-between items-center hover:bg-white/5 transition-colors"
                  onClick={() => setOpenFaqItem(openFaqItem === idx ? null : idx)}
                >
                  <h4 className="font-bold text-sm text-white pr-4">{item.q}</h4>
                  <ChevronRight className={cn('w-4 h-4 text-white/30 shrink-0 transition-transform duration-300', openFaqItem === idx && 'rotate-90 text-[#00FF00]')} />
                </div>
                {openFaqItem === idx && (
                  <div className="px-5 pb-5 text-sm text-white/50 leading-relaxed border-t border-white/5 pt-4">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        )
      },
      kontak: {
        title: 'Kontak Kami',
        subtitle: 'Kami siap membantu Anda',
        content: (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40" fill="#ffffff"><path d="M21.896,7.371c-.555,.598-2.089,2.177-4.319,3.897-2.338,1.804-4.986,3.258-5.098,3.319-.149,.082-.314,.123-.479,.123s-.33-.041-.48-.123c-.111-.061-2.759-1.515-5.098-3.319-2.23-1.72-3.764-3.299-4.32-3.898l-.589-.63c-.269,1.387-.513,3.211-.513,5.261,0,4.458,1.156,7.852,1.206,7.994,.112,.324,.383,.568,.717,.646,.178,.042,4.42,1.023,9.078,1.023,4.819,0,8.914-.983,9.086-1.025,.33-.08,.596-.322,.708-.643,.049-.141,1.206-3.51,1.206-7.996,0-2.067-.242-3.886-.509-5.265l-.594,.636Z"/><path d="M3.566,6.007c.409,.44,1.907,2.002,4.078,3.676,1.646,1.27,3.5,2.382,4.356,2.876,.856-.495,2.714-1.608,4.355-2.875,2.172-1.674,3.669-3.236,4.076-3.675l1.493-1.597c-.074-.243-.123-.385-.132-.411-.112-.319-.378-.559-.706-.639-.172-.042-4.257-1.025-9.087-1.025-4.744,0-8.907,.982-9.082,1.024-.333,.08-.601,.323-.712,.646-.009,.027-.057,.167-.129,.407l1.49,1.595Z"/></svg>), label: 'Email', value: 'otrvue@gmail.com', link: 'mailto:otrvue@gmail.com' },
                { icon: (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40" fill="#ffffff"><path d="M12,0a12,12,0,1,0,7.092,21.681l-1.775-2.419A9,9,0,1,1,21,12v1.5a1.5,1.5,0,0,1-3,0V12a6.023,6.023,0,1,0-1.922,4.388A4.48,4.48,0,0,0,24,13.5V12A12.013,12.013,0,0,0,12,0Zm0,15a3,3,0,1,1,3-3A3,3,0,0,1,12,15Z"/></svg>), label: 'Telegram', value: '@otrvue', link: 'https://t.me/otrvue' },
                { icon: (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40" fill="#ffffff"><path d="m12.126,21.68c-.052-.042-.095-.07-.15-.116-.678-.718-1.752-1.977-2.688-3.586h1.571l-.684-2h-1.873c-.493-1.234-.825-2.587-.825-4s.334-2.765.829-4h7.334c.294.736.54,1.508.683,2.317l2.103.72c-.091-1.062-.329-2.078-.653-3.036h3.363c.491,1.119.775,2.345.822,3.632.005.123.008.532.006.615l1.966.673c.023-.305.047-.609.047-.919h0C23.978,5.361,18.594-.022,11.978-.022S-.022,5.361-.022,11.978s5.383,12,12,12h0c.31,0,.616-.016.921-.039l-.773-2.259Zm-2.838-15.702c.933-1.603,2.013-2.868,2.69-3.586.676.716,1.75,1.985,2.681,3.586h-5.371Zm10.67,0h-3.019c-.723-1.451-1.591-2.689-2.36-3.645,2.177.588,4.057,1.891,5.379,3.645Zm-10.593-3.642c-.768.953-1.631,2.198-2.353,3.642h-3.017c1.32-1.751,3.197-3.053,5.369-3.642ZM2.818,7.978h3.36c-.422,1.245-.7,2.587-.7,4s.278,2.755.7,4h-3.36c-.538-1.226-.841-2.578-.841-4s.303-2.774.841-4Zm1.178,10h3.017c.728,1.457,1.599,2.689,2.371,3.647-2.181-.587-4.064-1.891-5.388-3.647Zm20.026-2.935l-6.108,2.874-2.874,6.106-4.67-13.651,13.652,4.671Z"/></svg>), label: 'Website', value: 'cocogo.store', link: 'https://cocogo.store' },
              ].map((c, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-5 flex items-start gap-4">
                  <span className="text-2xl">{c.icon}</span>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-white/30 font-bold mb-1">{c.label}</p>
                    {c.link ? (
                      <a href={c.link} target="_blank" rel="noreferrer" className="text-sm text-[#00FF00] hover:underline font-medium">{c.value}</a>
                    ) : (
                      <p className="text-sm text-white/70 font-medium">{c.value}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-[#00FF00]/5 border border-[#00FF00]/20 rounded-2xl p-5 text-sm text-white/60 leading-relaxed">
              <p className="font-bold text-white mb-2">Untuk Integrasi API</p>
              <p>Jika Anda developer atau penyedia layanan PPOB yang ingin mengintegrasikan sistem kami, kunjungi halaman <button onClick={onBack} className="text-[#00FF00] hover:underline">API Docs</button> atau hubungi kami melalui email di atas.</p>
            </div>
          </div>
        )
      }
    };

    const { title, subtitle, content } = pages[page];

    return (
      <div className="max-w-3xl mx-auto px-4 py-10 sm:py-16 space-y-8">
        <button onClick={onBack} className="flex items-center gap-2 text-xs text-white/40 hover:text-white transition-colors">
          <ChevronLeft className="w-4 h-4" /> Kembali ke Beranda
        </button>
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter">{title}</h1>
          <p className="text-sm text-white/40">{subtitle}</p>
        </div>
        <div>{content}</div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#060606] text-white font-sans selection:bg-[#00FF00] selection:text-black">
      <Header
        onCheckStatusClick={() => setShowCheckModal(true)}
        onDocsClick={() => {
          setCurrentView('docs');
          window.history.pushState({}, '', window.location.pathname);
        }}
      />

      <main className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
        {currentView === 'home' ? (
          <>
            {/* Banner Section */}
            <section className="mb-12">
              <div className="relative rounded-3xl overflow-hidden aspect-[21/9] sm:aspect-[3/1] bg-gradient-to-r from-green-900/40 to-black border border-white/5 group">
                <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/tech/1920/1080')] bg-cover bg-center mix-blend-overlay opacity-30 group-hover:scale-105 transition-transform duration-700"></div>
                <div className="relative h-full flex flex-col justify-center px-8 sm:px-16 space-y-4">
                  <div className="flex items-center gap-2 bg-[#00FF00]/20 text-[#00FF00] w-fit px-3 py-1 rounded-full text-[10px] uppercase font-black tracking-widest border border-[#00FF00]/30 animate-pulse">
                    Flash Sale!
                  </div>
                  <h2 className="text-3xl sm:text-5xl font-black tracking-tighter leading-none italic uppercase">
                    Top Up <br /> <span className="text-[#00FF00]">Super Fast</span>
                  </h2>
                  <p className="text-white/40 text-sm sm:text-base max-w-sm">
                    Get the best prices for mobile credit and data packages across all Indonesia providers. 24/7 Automation.
                  </p>
                </div>

                <div className="absolute bottom-6 left-16 hidden sm:flex items-center gap-4">
                  {[Award, History, HelpCircle].map((Icon, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[10px] font-bold text-white/40">
                      <div className="w-6 h-6 rounded-full border border-white/10 flex items-center justify-center"><Icon className="w-3 h-3" /></div>
                      <span>{idx === 0 ? 'Top Rated' : idx === 1 ? 'Quick History' : '24/7 Support'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Products Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Main Content Areas */}
              <div className="lg:col-span-8 space-y-8">

                {/* Step 1: User Detail */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8"
                >
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center font-bold text-lg text-white/40 ring-1 ring-white/10">1</div>
                    <div>
                      <h3 className="text-xl font-bold uppercase tracking-tight">Detail Pengguna</h3>
                      <p className="text-xs text-white/40 uppercase tracking-widest font-medium">Input your phone number</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="relative group">
                      <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-[#00FF00] transition-colors" />
                      <input
                        type="tel"
                        placeholder="0857xxxxxx"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSubmitPhone()}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-36 text-white font-mono text-lg focus:outline-none focus:border-[#00FF00] focus:ring-1 focus:ring-[#00FF00] transition-all"
                      />
                      {provider && (
                        <motion.div
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-[#00FF00]/10 border border-[#00FF00]/20 rounded-lg px-2 py-1"
                        >
                          <img src={getProviderLogo(provider)} alt={provider} className="h-4 object-contain" referrerPolicy="no-referrer" />
                          <span className="text-[10px] font-black text-[#00FF00] uppercase tracking-tighter">{provider}</span>
                        </motion.div>
                      )}
                    </div>

                    <button
                      onClick={handleSubmitPhone}
                      disabled={!provider || phoneNumber.length < 10 || loading}
                      className={cn(
                        "w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2",
                        provider && phoneNumber.length >= 10 && !loading
                          ? "bg-[#00FF00] hover:bg-[#00e600] text-black shadow-[0_0_20px_rgba(0,255,0,0.2)] cursor-pointer"
                          : loading
                          ? "bg-[#00FF00] text-black shadow-[0_0_20px_rgba(0,255,0,0.2)] opacity-80 cursor-not-allowed"
                          : "bg-white/5 text-white/20 cursor-not-allowed border border-white/10"
                      )}
                    >
                      {loading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                          Memuat...
                        </>
                      ) : (
                        <>
                          Cari Produk <ChevronRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl"
                      >
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <p className="text-xs text-red-300 font-medium">{error}</p>
                      </motion.div>
                    )}

                    <p className="text-[10px] text-white/20 px-2 italic uppercase">Masukkan nomor tujuan dengan benar untuk proses otomatis yang lancar.</p>
                  </div>
                </motion.div>

                {/* Step 2: Product Categories & Selection */}
                {submitted && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8">
                      <div className="flex items-center gap-4 mb-8">
                        <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center font-bold text-lg text-white/40 ring-1 ring-white/10">2</div>
                        <div>
                          <h3 className="text-xl font-bold uppercase tracking-tight">Pilih Produk</h3>
                          <p className="text-xs text-white/40 uppercase tracking-widest font-medium">Select your package</p>
                        </div>
                      </div>

                      {/* Category Tabs – horizontal scroll on mobile */}
                      <div className="flex items-stretch gap-2 p-1 bg-white/5 border border-white/10 rounded-2xl mb-6 overflow-x-auto">
                        {categories.map((cat) => (
                          <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={cn(
                              "shrink-0 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-tight transition-all whitespace-nowrap",
                              selectedCategory === cat.id
                                ? "bg-[#00FF00] text-black shadow-[0_0_15px_rgba(0,255,0,0.2)]"
                                : "text-white/40 hover:text-white hover:bg-white/5"
                            )}
                          >
                            {cat.name}
                          </button>
                        ))}
                      </div>

                      {/* Filter Bar – compact on mobile */}
                      {!loading && products.length > 0 && (
                        <div className="flex gap-2 mb-5 flex-wrap">
                          {/* Search */}
                          <div className="relative flex-1 min-w-[140px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
                            <input
                              type="text"
                              placeholder="Cari produk..."
                              value={productSearch}
                              onChange={e => setProductSearch(e.target.value)}
                              className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-8 pr-8 text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#00FF00] transition-all"
                            />
                            {productSearch && (
                              <button onClick={() => setProductSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          {/* Sort compact */}
                          <div className="flex gap-1.5">
                            {(['default', 'asc', 'desc'] as const).map(s => (
                              <button
                                key={s}
                                onClick={() => setProductSort(s)}
                                className={cn(
                                  "px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border whitespace-nowrap",
                                  productSort === s
                                    ? "bg-[#00FF00] text-black border-[#00FF00]"
                                    : "bg-white/5 text-white/40 border-white/10 hover:border-white/30"
                                )}
                              >
                                {s === 'default' ? '⊟' : s === 'asc' ? '↑' : '↓'}
                                <span className="hidden sm:inline ml-1">{s === 'default' ? 'Default' : s === 'asc' ? 'Termurah' : 'Termahal'}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Product Grid */}
                      {productsLoading || loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[...Array(4)].map((_, i) => (
                            <div key={i} className="h-28 bg-white/5 border border-white/10 rounded-2xl animate-pulse" />
                          ))}
                        </div>
                      ) : productsError ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex flex-col items-center justify-center py-12 gap-4 text-center"
                        >
                          <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                            <AlertCircle className="w-7 h-7 text-red-400" />
                          </div>
                          <div>
                            <p className="font-bold text-sm text-white/70">{productsError}</p>
                            <p className="text-[10px] text-white/30 mt-1 uppercase tracking-widest">Coba pilih kategori lain</p>
                          </div>
                        </motion.div>
                      ) : filteredProducts.length === 0 && productSearch ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex flex-col items-center justify-center py-12 gap-3 text-center"
                        >
                          <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                            <Search className="w-7 h-7 text-white/20" />
                          </div>
                          <div>
                            <p className="font-bold text-sm text-white/40">Produk tidak ditemukan</p>
                            <p className="text-[10px] text-white/20 mt-1">Coba kata kunci lain</p>
                          </div>
                        </motion.div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                          <AnimatePresence mode="wait">
                            {filteredProducts.map((item, idx) => (
                              <motion.div
                                key={item.orderParameters.productCode}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ delay: idx * 0.05 }}
                                onClick={() => setSelectedProduct(item)}
                                className={cn(
                                  "relative flex flex-col p-5 border rounded-2xl cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]",
                                  selectedProduct?.orderParameters.productCode === item.orderParameters.productCode
                                    ? "bg-white/10 border-[#00FF00] shadow-[0_0_20px_rgba(0,255,0,0.1)]"
                                    : "bg-white/5 border-white/10 hover:border-white/30"
                                )}
                              >
                                {idx === 0 && (
                                  <div className="absolute top-0 right-4 -translate-y-1/2 bg-red-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest shadow-lg italic">Hot</div>
                                )}
                                <div className="flex justify-between items-start mb-4">
                                  <div>
                                    <h4 className="font-black text-sm uppercase tracking-tight">{item.title}</h4>
                                    <p className="text-[10px] text-white/40 leading-tight line-clamp-1">{item.description}</p>
                                  </div>
                                  <div className="p-1.5 rounded-lg bg-white/5 border border-white/10">
                                    {selectedCategory.includes('data') ? <Wifi className="w-3 h-3 text-[#00FF00]" /> : <Smartphone className="w-3 h-3 text-[#00FF00]" />}
                                  </div>
                                </div>
                                <div className="mt-auto flex items-center justify-between pt-4 border-t border-white/5">
                                  <span className="text-white/40 text-[9px] uppercase font-bold tracking-widest">Harga</span>
                                  <span className="text-[#00FF00] font-black text-sm">{item.productInfo.price}</span>
                                </div>
                                {selectedProduct?.orderParameters.productCode === item.orderParameters.productCode && (
                                  <motion.div layoutId="check" className="absolute -top-1.5 -right-1.5 bg-[#00FF00] rounded-full p-1 border-2 border-black">
                                    <CheckCircle2 className="w-3 h-3 text-black" />
                                  </motion.div>
                                )}
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Sidebar / Order List */}
              <div className="lg:col-span-4 sticky top-28" id="review-section">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden"
                >
                  <div className="p-6 border-b border-white/10 bg-white/5">
                    <h3 className="font-bold flex items-center gap-2 italic uppercase tracking-tighter">
                      <ShoppingCart className="w-4 h-4 text-[#00FF00]" /> Review Pesanan
                    </h3>
                  </div>

                  <div className="p-6 space-y-6">
                    {!selectedProduct ? (
                      <div className="py-8 text-center space-y-3">
                        <div className="w-16 h-16 rounded-full bg-white/5 border border-dashed border-white/20 mx-auto flex items-center justify-center">
                          <Package className="w-8 h-8 text-white/10" />
                        </div>
                        <p className="text-xs text-white/20 uppercase tracking-widest font-bold">No items selected</p>
                      </div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="space-y-4"
                      >
                        <div className="p-4 bg-white/5 border border-white/10 rounded-2xl">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                              <Smartphone className="w-6 h-6 text-[#00FF00]" />
                            </div>
                            <div>
                              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Produk</p>
                              <h4 className="font-black text-sm uppercase">{selectedProduct.title}</h4>
                            </div>
                          </div>
                          <div className="space-y-2 pt-4 border-t border-white/5">
                            <div className="flex justify-between text-xs">
                              <span className="text-white/40">Tujuan</span>
                              <span className="font-mono text-[10px]">{phoneNumber}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-white/40">Kategori</span>
                              <span className="uppercase text-[9px] font-bold tracking-tight">{categories.find(c => c.id === selectedCategory)?.name}</span>
                            </div>
                            {selectedProduct.productInfo.activePeriod && (
                              <div className="flex justify-between text-xs">
                                <span className="text-white/40">Masa Berlaku</span>
                                <span className="text-[10px] font-bold">{selectedProduct.productInfo.activePeriod}</span>
                              </div>
                            )}
                          </div>

                          {/* Description */}
                          {selectedProduct.description && (
                            <div className="pt-3 border-t border-white/5">
                              <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1.5">Deskripsi</p>
                              <p className="text-[11px] text-white/60 leading-relaxed">{selectedProduct.description}</p>
                            </div>
                          )}

                          {/* Details */}
                          {selectedProduct.details && selectedProduct.details.length > 0 && (
                            <div className="pt-3 border-t border-white/5">
                              <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-2">Detail</p>
                              <ul className="space-y-1">
                                {selectedProduct.details.map((d, i) => (
                                  <li key={i} className="flex items-start gap-2 text-[11px] text-white/60">
                                    <span className="text-[#00FF00] mt-0.5 shrink-0">›</span>
                                    <span>{d}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Terms */}
                          {selectedProduct.terms && (
                            <div className="pt-3 border-t border-white/5">
                              <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1.5">Syarat & Ketentuan</p>
                              <p className="text-[10px] text-white/30 leading-relaxed italic">{selectedProduct.terms}</p>
                            </div>
                          )}
                        </div>

                        <div className="pt-4 space-y-3">
                          <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-white/40 uppercase tracking-widest">Total Bayar</span>
                            <span className="text-2xl font-black text-[#00FF00] tracking-tighter">{selectedProduct.productInfo.price}</span>
                          </div>

                          <button
                            onClick={handleOrderClick}
                            disabled={loading}
                            className="w-full bg-[#00FF00] hover:bg-[#00e600] text-black font-black py-4 rounded-2xl uppercase tracking-widest text-xs transition-all shadow-[0_0_30px_rgba(0,255,0,0.15)] flex items-center justify-center gap-2 group disabled:bg-[#00cc00] disabled:opacity-75 disabled:cursor-not-allowed"
                          >
                            {loading ? (
                              <>
                                <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                Memproses...
                              </>
                            ) : (
                              <>
                                DAPATKAN KODE PEMBAYARAN <TrendingUp className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                              </>
                            )}
                          </button>
                        </div>
                      </motion.div>
                    )}

                    <div className="p-4 bg-[#00FF00]/5 border border-[#00FF00]/10 rounded-2xl flex gap-3">
                      <AlertCircle className="w-4 h-4 text-[#00FF00] shrink-0" />
                      <p className="text-[10px] text-white/60 leading-normal font-medium">Proses pengiriman otomatis masuk ke nomor tujuan Anda. Pastikan nomor sudah benar.</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* SEO Content Section */}
            <section className="mt-16 sm:mt-24 space-y-8 bg-white/5 border border-white/10 rounded-[32px] sm:rounded-[40px] p-6 sm:p-16">
              <div className="space-y-6">
                <h2 className="text-2xl sm:text-4xl font-black italic uppercase tracking-tighter leading-tight">
                  Platform Kode Pembayaran <br /> <span className="text-[#00FF00]">Pulsa & Kuota Pascabayar</span>
                </h2>
                <div className="space-y-4 text-white/40 text-sm leading-relaxed max-w-3xl">
                  <p>
                    COCOGO menyediakan kode pembayaran (payment code) secara instan untuk siapa saja yang ingin membeli pulsa dan kuota produk pascabayar. Cukup masukkan nomor tujuan, pilih produk, dan dapatkan kode pembayaran dalam hitungan detik.
                  </p>
                  <p>
                    Kami juga membuka akses API terbuka untuk developer dan penyedia layanan <strong className="text-white/60">PPOB (Payment Point Online Bank)</strong>. Integrasikan layanan kode pembayaran pulsa &amp; kuota langsung ke dalam aplikasi atau website Anda dengan mudah melalui REST API kami.
                  </p>
                </div>
              </div>
            </section>

            {/* FAQ Section */}
            <section className="mt-24 space-y-12">
              <div className="text-center space-y-4">
                <h2 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter">Frequently <span className="text-[#00FF00]">Questions</span></h2>
                <p className="text-white/40 text-sm max-w-lg mx-auto uppercase tracking-widest font-bold">Semua yang Anda butuhkan ada di sini</p>
              </div>

              <div className="max-w-3xl mx-auto space-y-4">
                {[
                  { q: 'Apa itu COCOGO?', a: 'COCOGO adalah platform yang menyediakan kode pembayaran (payment code) secara instan untuk produk pascabayar seperti pulsa dan kuota. Siapa saja bisa menggunakannya langsung di website, atau mengintegrasikannya ke sistem PPOB via API.' },
                  { q: 'Apa itu sistem PPOB?', a: 'PPOB (Payment Point Online Bank) adalah sistem pembayaran tagihan dan top-up yang terintegrasi secara online. COCOGO menyediakan API yang bisa diintegrasikan ke platform PPOB Anda.' },
                  { q: 'Bagaimana cara mendapatkan kode pembayaran?', a: 'Masukkan nomor tujuan, pilih kategori dan produk, lalu klik Beli Sekarang. Sistem akan otomatis menghasilkan kode pembayaran dan barcode QRIS dalam hitungan detik.' },
                  { q: 'Apakah tersedia API untuk integrasi?', a: 'Ya. COCOGO menyediakan REST API terbuka yang bisa digunakan untuk mengambil produk, membuat pesanan, dan mengecek status pembayaran. Lihat halaman API Docs untuk panduan lengkapnya.' }
                ].map((item, idx) => (
                  <div key={idx} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden transition-all">
                    <div
                      className="p-6 cursor-pointer flex justify-between items-center hover:bg-white/5 transition-colors"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    >
                      <h4 className="font-bold text-sm md:text-base tracking-tight">{item.q}</h4>
                      <ChevronRight className={cn(
                        "w-5 h-5 text-white/40 transition-all duration-300",
                        openFaq === idx && "transform rotate-90 text-[#00FF00]"
                      )} />
                    </div>
                    {openFaq === idx && (
                      <div className="px-6 pb-6 text-sm text-white/60 leading-relaxed animate-in fade-in slide-in-from-top-2 duration-300">
                        {item.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : currentView === 'status' ? (
          <StatusView />
        ) : currentView === 'docs' ? (
          <ApiDocsView />
        ) : (['tentang', 'syarat', 'privasi', 'faq', 'kontak'] as InfoPageType[]).includes(currentView as InfoPageType) ? (
          <InfoPageView page={currentView as InfoPageType} onBack={() => { setCurrentView('home'); window.scrollTo(0, 0); }} />
        ) : (
          <ApiDocsView />
        )}
      </main>

      <Footer onNavigate={(page) => { setCurrentView(page); window.scrollTo(0, 0); }} />

      {/* Modals & Popups */}
      <AnimatePresence>
        {/* Confirm Order Modal */}
        {showConfirmModal && selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={() => !loading && setShowConfirmModal(false)}></div>
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative bg-[#111] border border-white/10 rounded-[32px] w-full max-w-md overflow-hidden"
            >
              <div className="p-8 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold italic uppercase tracking-tighter">Konfirmasi <span className="text-[#00FF00]">Pesanan</span></h3>
                  <button onClick={() => !loading && setShowConfirmModal(false)} className="p-2 hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
                </div>

                <div className="bg-white/5 p-5 rounded-2xl border border-white/5 space-y-4">
                  <div className="flex justify-between text-sm border-b border-white/5 pb-3">
                    <span className="text-white/40">Produk</span>
                    <span className="font-bold text-right pl-4">{selectedProduct.title}</span>
                  </div>
                  <div className="flex justify-between text-sm border-b border-white/5 pb-3">
                    <span className="text-white/40">Tujuan</span>
                    <span className="font-mono">{phoneNumber}</span>
                  </div>
                  <div className="flex justify-between text-sm py-1">
                    <span className="text-white/40">Total</span>
                    <span className="text-xl font-black text-[#00FF00]">{selectedProduct.productInfo.price}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirmModal(false)}
                    disabled={loading}
                    className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all text-white/60"
                  >
                    Batal
                  </button>
                  <button
                    onClick={confirmOrder}
                    disabled={loading}
                    className="flex-[2] py-4 bg-[#00FF00] shadow-[0_0_20px_rgba(0,255,0,0.2)] rounded-2xl text-xs font-black uppercase tracking-widest text-black hover:bg-[#00e600] transition-all flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <><span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Memproses</>
                    ) : (
                      <><CheckCircle2 className="w-4 h-4" /> Ya, Lanjutkan</>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Check Status Modal */}
        {showCheckModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={() => setShowCheckModal(false)}></div>
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative bg-[#111] border border-white/10 rounded-[32px] w-full max-w-md overflow-hidden"
            >
              <div className="p-8 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold italic uppercase tracking-tighter">Cek <span className="text-[#00FF00]">Pesanan</span></h3>
                  <button onClick={() => setShowCheckModal(false)} className="p-2 hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block">Kode Pembayaran</label>
                    <input
                      type="text"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm font-mono focus:outline-none focus:border-[#00FF00] transition-colors"
                      placeholder="Masukkan kode pembayaran..."
                      value={checkCode}
                      onChange={e => setCheckCode(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-2 block">Provider Tujuan</label>
                    <select
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm font-bold uppercase focus:outline-none focus:border-[#00FF00] transition-colors appearance-none"
                      value={checkProvider}
                      onChange={e => setCheckProvider(e.target.value)}
                    >
                      <option value="" disabled className="text-black">Pilih Provider</option>
                      <option value="TELKOMSEL" className="text-black">TELKOMSEL</option>
                      <option value="INDOSAT" className="text-black">INDOSAT</option>
                      <option value="XL" className="text-black">XL</option>
                      <option value="AXIS" className="text-black">AXIS</option>
                      <option value="SMARTFREN" className="text-black">SMARTFREN</option>
                      <option value="TRI" className="text-black">TRI (3)</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (!checkCode || !checkProvider) return;
                    setShowCheckModal(false);
                    setStatusPaymentCode(checkCode);
                    setProvider(checkProvider);
                    setCurrentView('status');
                    window.history.pushState({}, '', `?paymentCode=${checkCode}&provider=${checkProvider}`);
                  }}
                  disabled={!checkCode || !checkProvider}
                  className="w-full py-4 bg-[#00FF00] shadow-[0_0_20px_rgba(0,255,0,0.2)] rounded-2xl text-xs font-black uppercase tracking-widest text-black hover:bg-[#00e600] disabled:bg-white/10 disabled:text-white/20 disabled:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" /> Cari Pesanan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Check Button for Mobile */}
      <div className="lg:hidden fixed bottom-6 right-6 z-40">
        <button
          onClick={() => {
            const el = document.getElementById('review-section');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="w-14 h-14 bg-[#00FF00] rounded-full shadow-[0_0_20px_rgba(0,255,0,0.4)] flex items-center justify-center text-black"
        >
          <ShoppingCart className="w-6 h-6" />
        </button>
      </div>

      {/* Custom Styles for better scalling and scrollbar */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
}
