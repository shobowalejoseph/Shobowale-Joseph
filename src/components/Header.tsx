import {
  Boxes,
  ChevronDown,
  FileText,
  HardDrive,
  Headphones,
  History,
  Laptop,
  LayoutGrid,
  Menu,
  Monitor,
  Package,
  PcCase,
  Printer,
  ShoppingBag,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ActiveView, PartCategory } from '../types';
import { AD_TECH_LOGO_SRC } from './TermsView';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeView: ActiveView;
  activeCategory: 'All' | PartCategory;
  onSelectView: (view: ActiveView) => void;
  onSelectCategory: (category: 'All' | PartCategory) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({
  activeView,
  activeCategory,
  onSelectView,
  onSelectCategory,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    if (moreOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [moreOpen]);

  const isCatalogAll =
    activeView === 'catalog' &&
    activeCategory !== 'Monitor' &&
    activeCategory !== 'Phone' &&
    activeCategory !== 'Laptop' &&
    activeCategory !== 'Audio';
  const monitorsActive = activeView === 'catalog' && activeCategory === 'Monitor';
  const phonesActive = activeView === 'catalog' && activeCategory === 'Phone';
  const laptopsActive = activeView === 'catalog' && activeCategory === 'Laptop';
  const audioActive = activeView === 'catalog' && activeCategory === 'Audio';
  const moreActive = activeView === 'movements' || activeView === 'terms';

  function pickCategory(cat: 'All' | PartCategory) {
    onSelectCategory(cat);
    setMoreOpen(false);
    setMobileOpen(false);
  }

  function pickView(view: ActiveView) {
    onSelectView(view);
    setMoreOpen(false);
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-30">
      {/* Sleek Deep-Navy Top Bar matching footer */}
      <div className="bg-[#0B2246] text-[#DBEAFE] border-b border-[#1D4ED8]/40">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4 text-[11px] font-medium">
          <div className="flex items-center gap-2 truncate">
            <span className="text-white font-semibold">Adeola Technologies</span>
            <span aria-hidden="true" className="text-[#60A5FA]">·</span>
            <span className="text-[#BFDBFE] truncate">
              Open 24/7 — Place orders anytime online
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-[#BFDBFE] whitespace-nowrap shrink-0">
              <span>Payments:</span>
              <span className="text-white">Card · OPay · SmartCash · MoMo · PalmPay</span>
            </div>
            <PWAInstallButton variant="topbar" />
          </div>
        </div>
      </div>

      {/* Main Frosted Glass Navigation Bar */}
      <div className="bg-white/94 backdrop-blur-xl border-b border-[#CBD9EC] shadow-[0_4px_22px_rgba(11,34,70,0.07)]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-[66px] flex items-center justify-between gap-3 lg:gap-5">
          {/* Zone 1: Brand Emblem & Wordmark */}
          <button
            type="button"
            onClick={() => pickCategory('All')}
            aria-label="Adeola Technologies Home"
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
          >
            <span className="h-11 w-[74px] px-1 overflow-hidden flex items-center justify-center rounded-lg bg-white border border-[#CBD9EC]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] shrink-0">
              <img
                src={AD_TECH_LOGO_SRC}
                alt="Adeola Technologies"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </span>
            <span className="hidden sm:flex flex-col text-left leading-none">
              <span className="font-display text-[14px] font-bold tracking-[-0.02em] text-[#0B2246] group-hover:text-[#1D4ED8] transition-colors">
                Adeola Technologies
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase text-[#3A547A]">
                Tech Store
              </span>
            </span>
          </button>

          {/* Zone 2: Refined Segmented Category Rail */}
          <nav
            aria-label="Primary categories"
            className="hidden md:flex items-center gap-0.5 p-1 rounded-xl bg-[#EFF5FC] border border-[#CBD9EC]/90"
          >
            <button
              type="button"
              onClick={() => pickCategory('All')}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                isCatalogAll
                  ? 'bg-white text-[#1D4ED8] shadow-[0_1px_4px_rgba(11,34,70,0.10)]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-white/60'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={() => pickCategory('Phone')}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                phonesActive
                  ? 'bg-white text-[#1D4ED8] shadow-[0_1px_4px_rgba(11,34,70,0.10)]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-white/60'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Phones</span>
            </button>

            <button
              type="button"
              onClick={() => pickCategory('Monitor')}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                monitorsActive
                  ? 'bg-white text-[#1D4ED8] shadow-[0_1px_4px_rgba(11,34,70,0.10)]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-white/60'
              }`}
            >
              <Monitor className="w-3.5 h-3.5 shrink-0" />
              <span>Monitors</span>
            </button>

            <button
              type="button"
              onClick={() => pickCategory('Laptop')}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                laptopsActive
                  ? 'bg-white text-[#1D4ED8] shadow-[0_1px_4px_rgba(11,34,70,0.10)]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-white/60'
              }`}
            >
              <Laptop className="w-3.5 h-3.5 shrink-0" />
              <span>Laptops</span>
            </button>

            <button
              type="button"
              onClick={() => pickCategory('Audio')}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                audioActive
                  ? 'bg-white text-[#1D4ED8] shadow-[0_1px_4px_rgba(11,34,70,0.10)]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-white/60'
              }`}
            >
              <Headphones className="w-3.5 h-3.5 shrink-0" />
              <span>Audio</span>
            </button>

            {/* More Dropdown */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                className={`px-2.5 py-1.5 text-[13px] font-medium rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                  moreActive || moreOpen
                    ? 'bg-white text-[#1D4ED8] shadow-[0_1px_4px_rgba(11,34,70,0.10)]'
                    : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-white/60'
                }`}
              >
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${moreOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {moreOpen && (
                <div className="absolute right-0 mt-2.5 w-64 rounded-xl bg-white border border-[#CBD9EC] shadow-[0_16px_40px_rgba(11,34,70,0.16)] p-2 z-50">
                  <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                    More Departments
                  </div>
                  <button
                    type="button"
                    onClick={() => pickCategory('Desktop')}
                    className="w-full px-2.5 py-2 text-left text-sm text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8] rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <PcCase className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    Desktop PCs
                  </button>
                  <button
                    type="button"
                    onClick={() => pickCategory('Printer')}
                    className="w-full px-2.5 py-2 text-left text-sm text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8] rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <Printer className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    Printers
                  </button>
                  <button
                    type="button"
                    onClick={() => pickCategory('Flash Drive')}
                    className="w-full px-2.5 py-2 text-left text-sm text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8] rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <HardDrive className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    Flash Drives
                  </button>

                  <div className="my-1.5 border-t border-[#CBD9EC]" />

                  <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                    Store &amp; Admin
                  </div>
                  <button
                    type="button"
                    onClick={() => pickView('orders')}
                    className="w-full lg:hidden px-2.5 py-2 text-left text-sm text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8] rounded-lg flex items-center gap-2.5 cursor-pointer"
                  >
                    <Package className="w-4 h-4 shrink-0" />
                    Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => pickView('inventory')}
                    className="w-full lg:hidden px-2.5 py-2 text-left text-sm text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8] rounded-lg flex items-center gap-2.5 cursor-pointer"
                  >
                    <Boxes className="w-4 h-4 shrink-0" />
                    Inventory Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => pickView('movements')}
                    className={`w-full px-2.5 py-2 text-left text-sm rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors ${
                      activeView === 'movements'
                        ? 'bg-[#EFF5FC] text-[#1D4ED8] font-medium'
                        : 'text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8]'
                    }`}
                  >
                    <History className="w-4 h-4 shrink-0" />
                    Stock Movements
                  </button>
                  <button
                    type="button"
                    onClick={() => pickView('terms')}
                    className={`w-full px-2.5 py-2 text-left text-sm rounded-lg flex items-center gap-2.5 cursor-pointer transition-colors ${
                      activeView === 'terms'
                        ? 'bg-[#EFF5FC] text-[#1D4ED8] font-medium'
                        : 'text-[#0B2246] hover:bg-[#EFF5FC] hover:text-[#1D4ED8]'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    Terms &amp; Conditions
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Quick Account Links + Order Button + Mobile Toggle */}
          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => pickView('orders')}
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-2 text-[13px] font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeView === 'orders'
                  ? 'text-[#1D4ED8] bg-[#EFF5FC]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-[#EFF5FC]/70'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>Orders</span>
            </button>

            <button
              type="button"
              onClick={() => pickView('inventory')}
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-2 text-[13px] font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeView === 'inventory'
                  ? 'text-[#1D4ED8] bg-[#EFF5FC]'
                  : 'text-[#24416B] hover:text-[#1D4ED8] hover:bg-[#EFF5FC]/70'
              }`}
            >
              <Boxes className="w-4 h-4 shrink-0" />
              <span>Inventory</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="h-10 px-3.5 sm:px-4 text-sm font-medium text-white bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:from-[#1E40AF] hover:to-[#1D4ED8] shadow-[0_4px_14px_rgba(29,78,216,0.28)] rounded-lg inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer font-mono-num focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{cartCount > 0 ? `Order (${cartCount})` : 'Order List'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="md:hidden h-10 w-10 rounded-lg border border-[#CBD9EC] bg-[#EFF5FC] text-[#0B2246] flex items-center justify-center hover:bg-[#DCE8F8] cursor-pointer transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-[#CBD9EC] bg-white/98 backdrop-blur-xl px-4 py-4 space-y-4 shadow-[0_18px_36px_rgba(11,34,70,0.16)]">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B] px-1 mb-2">
              Shop Departments
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => pickCategory('All')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  isCatalogAll
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246] hover:bg-[#EFF5FC]/60'
                }`}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                All Products
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Phone')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  phonesActive
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246] hover:bg-[#EFF5FC]/60'
                }`}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                Phones
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Monitor')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  monitorsActive
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246] hover:bg-[#EFF5FC]/60'
                }`}
              >
                <Monitor className="w-4 h-4 shrink-0" />
                Monitors
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Laptop')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  laptopsActive
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246] hover:bg-[#EFF5FC]/60'
                }`}
              >
                <Laptop className="w-4 h-4 shrink-0" />
                Laptops
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Audio')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  audioActive
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246] hover:bg-[#EFF5FC]/60'
                }`}
              >
                <Headphones className="w-4 h-4 shrink-0" />
                Audio &amp; BT
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Desktop')}
                className="px-3 py-2.5 text-sm font-medium rounded-lg border border-[#CBD9EC] text-[#0B2246] flex items-center gap-2 cursor-pointer hover:bg-[#EFF5FC]/60"
              >
                <PcCase className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
                Desktops
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Printer')}
                className="px-3 py-2.5 text-sm font-medium rounded-lg border border-[#CBD9EC] text-[#0B2246] flex items-center gap-2 cursor-pointer hover:bg-[#EFF5FC]/60"
              >
                <Printer className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
                Printers
              </button>
              <button
                type="button"
                onClick={() => pickCategory('Flash Drive')}
                className="px-3 py-2.5 text-sm font-medium rounded-lg border border-[#CBD9EC] text-[#0B2246] flex items-center gap-2 cursor-pointer hover:bg-[#EFF5FC]/60"
              >
                <HardDrive className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
                Flash Drives
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#CBD9EC]">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B] px-1 mb-2">
              Manage &amp; Info
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => pickView('orders')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  activeView === 'orders'
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246]'
                }`}
              >
                <Package className="w-4 h-4 shrink-0" />
                Orders
              </button>
              <button
                type="button"
                onClick={() => pickView('inventory')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  activeView === 'inventory'
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246]'
                }`}
              >
                <Boxes className="w-4 h-4 shrink-0" />
                Inventory
              </button>
              <button
                type="button"
                onClick={() => pickView('movements')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  activeView === 'movements'
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246]'
                }`}
              >
                <History className="w-4 h-4 shrink-0" />
                Movements
              </button>
              <button
                type="button"
                onClick={() => pickView('terms')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                  activeView === 'terms'
                    ? 'border-[#1D4ED8] bg-[#EFF5FC] text-[#1D4ED8]'
                    : 'border-[#CBD9EC] text-[#0B2246]'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                Terms
              </button>
            </div>
          </div>

          <PWAInstallButton variant="mobile" />
        </div>
      )}
    </header>
  );
}
