import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  LogOut,
  Package,
  LayoutDashboard,
  Sun,
  Moon,
  ChevronRight,
} from "lucide-react";

import { useAppDispatch, useAppSelector } from "../store";
import { logoutUser } from "../store/authSlice";
import { toggleCartDrawer } from "../store/cartSlice";
import { useTheme } from "../utils/theme";

const navLinkClass = (isActive: boolean) =>
  `relative py-1 whitespace-nowrap font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif] text-[12px] xl:text-[12.5px] font-medium uppercase tracking-[0.11em] transition-colors after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-black after:transition-all after:duration-300 ${
    isActive
      ? "text-black font-semibold after:w-full"
      : "text-black/80 hover:text-black after:w-0 hover:after:w-full"
  }`;

const iconButtonClass =
  "relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-black transition-colors hover:bg-black/5 hover:text-black";

const WHATSAPP_URL =
  "https://wa.me/918117969889?text=" +
  encodeURIComponent(
    "Hello Hydra Skincare Team! I would like to enquire about your botanical formulations and products.",
  );

const iconClass = "h-[19px] w-[19px]";

const badgeClass =
  "absolute right-0.5 top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#85CED1] px-1 text-[9.5px] font-bold leading-none text-[#0C241B]";

const prefetched = new Set<string>();
const routeLoaders: Record<string, () => Promise<unknown>> = {
  "/shop": () => import("../pages/ShopPage"),
  "/about": () => import("../pages/AboutPage"),
  "/innovation": () => import("../pages/Innovation"),
  "/blog": () => import("../pages/BlogPage"),
  "/contact": () => import("../pages/ContactPage"),
};

const prefetchRoute = (path: string) => {
  if (prefetched.has(path)) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const loader = routeLoaders[path];
  if (loader) {
    prefetched.add(path);
    loader().catch(() => prefetched.delete(path));
  }
};

const mobileLinks = [
 
  { to: "/about", label: "About" },
  { to: "/innovation", label: "Innovation" },
  { to: "/shop", label: "Shop" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
  
];

export const Navbar: React.FC = () => {
  const dispatch = useAppDispatch();
  const { isDark, toggle: toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const cartItems = useAppSelector((state) => state.cart.items);
  const wishlistItems = useAppSelector((state) => state.wishlist.items);

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileDropdownRef = useRef<HTMLDivElement>(null);

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdowns on path change
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // Click outside to close user dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        (!dropdownRef.current ||
          !dropdownRef.current.contains(target)) &&
        (!mobileDropdownRef.current ||
          !mobileDropdownRef.current.contains(target))
      ) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setMobileMenuOpen(false);
      setSearchQuery("");
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    setUserDropdownOpen(false);
    navigate("/");
  };

  // On the home page the navbar floats over the hero and stays clear until the user scrolls
  const isHome = location.pathname === "/";
  const isTransparent =
    !isDark && isHome && !isScrolled && !searchOpen && !mobileMenuOpen;

  return (
    <header
      className={`${isHome ? "fixed inset-x-0" : "sticky"} top-0 z-40 w-full transition-all duration-300`}
    >
      {/* Main Navigation Bar */}
      <nav
        className={`w-full text-black transition-all duration-300 ${
          isTransparent
            ? "bg-transparent border-b border-transparent"
            : isScrolled
              ? "bg-white/95 backdrop-blur-md shadow-[0_10px_30px_-12px_rgba(0,0,0,0.12)] border-b border-black/10"
              : "bg-white border-b border-black/10"
        }`}
      >
        <div
          className={`max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 transition-all duration-300 ${
            isScrolled
              ? "h-[64px] sm:h-[68px] lg:h-[72px]"
              : "h-[72px] sm:h-[78px] lg:h-[84px]"
          }`}
        >
          {/* Left: Mobile Hamburger + Desktop Navigation Links */}
          <div className="flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="-ml-1.5 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-black hover:bg-black/5 hover:text-black focus:outline-none lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
              ) : (
                <Menu className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
              )}
            </button>

            <div className="relative lg:hidden" ref={mobileDropdownRef}>
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className={`${iconButtonClass} h-9 w-9 sm:h-10 sm:w-10`}
                aria-label="User Account"
              >
                <User className={iconClass} strokeWidth={1.5} />
              </button>

              {userDropdownOpen && (
                <div className="absolute left-0 top-full mt-3 w-56 rounded-xl border border-[#EDE8E1] bg-white py-2 shadow-xl z-50">
                  {isAuthenticated && user ? (
                    <>
                      <div className="border-b border-gray-100 px-4 py-2">
                        <p className="truncate text-xs font-semibold text-gray-900">
                          {user.name}
                        </p>
                        <p className="truncate text-[11px] text-gray-500">
                          {user.email}
                        </p>
                      </div>

                      {user.role === "admin" && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black hover:bg-black/5"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          <span>Admin Dashboard</span>
                        </Link>
                      )}

                      {user.role === "sales_manager" && (
                        <Link
                          to="/admin/sales-portal"
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black hover:bg-black/5"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          <span>Sales Portal</span>
                        </Link>
                      )}

                      <Link
                        to="/profile"
                        className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#FAF8F5]"
                      >
                        <User className="h-4 w-4 text-gray-500" />
                        <span>My Account</span>
                      </Link>

                      <Link
                        to="/orders"
                        className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#FAF8F5]"
                      >
                        <Package className="h-4 w-4 text-gray-500" />
                        <span>Order History</span>
                      </Link>

                      <Link
                        to="/wishlist"
                        className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#FAF8F5]"
                      >
                        <Heart className="h-4 w-4 text-gray-500" />
                        <span>Wishlist ({wishlistItems.length})</span>
                      </Link>

                      <div className="my-1 border-t border-gray-100" />

                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <div className="p-3 text-center">
                      <p className="mb-2 text-xs text-gray-600">
                        Welcome to Hydra Skincare
                      </p>
                      <Link
                        to="/auth"
                        className="block w-full rounded-lg bg-[#85CED1] py-2 text-xs font-semibold text-[#0C241B] transition-colors hover:bg-[#6FBEC2]"
                      >
                        Sign In / Register
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="hidden lg:flex items-center gap-5 xl:gap-8">
              {/* <Link to="/" className={navLinkClass(location.pathname === '/')}>
                Home
              </Link> */}

              <Link
                to="/about"
                onMouseEnter={() => prefetchRoute("/about")}
                onTouchStart={() => prefetchRoute("/about")}
                className={navLinkClass(location.pathname === "/about")}
              >
                About
              </Link>

              <Link
                to="/innovation"
                onMouseEnter={() => prefetchRoute("/innovation")}
                onTouchStart={() => prefetchRoute("/innovation")}
                className={navLinkClass(location.pathname.toLowerCase().startsWith("/innovation"))}
              >
                Innovation
              </Link>

              <Link
                to="/shop"
                onMouseEnter={() => prefetchRoute("/shop")}
                onTouchStart={() => prefetchRoute("/shop")}
                className={navLinkClass(location.pathname.startsWith("/shop"))}
              >
                Shop
              </Link>

              <Link
                to="/blog"
                onMouseEnter={() => prefetchRoute("/blog")}
                onTouchStart={() => prefetchRoute("/blog")}
                className={navLinkClass(location.pathname.startsWith("/blog"))}
              >
                Blog
              </Link>

              <Link
                to="/contact"
                onMouseEnter={() => prefetchRoute("/contact")}
                onTouchStart={() => prefetchRoute("/contact")}
                className={navLinkClass(location.pathname === "/contact")}
              >
                Contact
              </Link>
              {/* 
              <Link to="/career" className={navLinkClass(location.pathname === '/career')}>
                Career
              </Link> */}
            </div>
          </div>

          {/* Center: Hydra Brand Wordmark & Emblem */}
          <Link
            to="/"
            className="flex flex-shrink-0 items-center justify-center py-1"
            aria-label="Hydra home"
          >
            <img
              src="/images/home/Logo.png"
              alt="Hydra Professional Beauty"
              decoding="async"
              draggable={false}
              className={`w-auto select-none object-contain transition-all duration-300 [filter:brightness(0)] ${
                isScrolled
                  ? "h-9 sm:h-10 lg:h-[44px]"
                  : "h-11 sm:h-12 lg:h-[52px]"
              }`}
            />
          </Link>

          {/* Right actions: Search, Theme, Account, Wishlist, Bag */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-1.5">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className={`${iconButtonClass} hidden sm:flex`}
              aria-label="Search products"
            >
              <Search className={iconClass} strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className={`${iconButtonClass} hidden sm:flex`}
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              title={isDark ? "Light mode" : "Dark mode"}
            >
              {isDark ? (
                <Sun className={iconClass} strokeWidth={1.5} />
              ) : (
                <Moon className={iconClass} strokeWidth={1.5} />
              )}
            </button>

            <Link
              to="/wishlist"
              className={`${iconButtonClass} hidden sm:flex`}
              aria-label="Wishlist"
            >
              <Heart className={iconClass} strokeWidth={1.5} />
              {wishlistItems.length > 0 && (
                <span className={badgeClass}>{wishlistItems.length}</span>
              )}
            </Link>

            <div className="relative hidden lg:block" ref={dropdownRef}>
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className={iconButtonClass}
                aria-label="User Account"
              >
                <User className={iconClass} strokeWidth={1.5} />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 top-full mt-3 w-56 bg-white rounded-xl shadow-xl border border-[#EDE8E1] py-2 z-50">
                  {isAuthenticated && user ? (
                    <>
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {user.email}
                        </p>
                      </div>

                      {user.role === "admin" && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black hover:bg-black/5"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          <span>Admin Dashboard</span>
                        </Link>
                      )}

                      {user.role === "sales_manager" && (
                        <Link
                          to="/admin/sales-portal"
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black hover:bg-black/5"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          <span>Sales Portal</span>
                        </Link>
                      )}

                      <Link
                        to="/profile"
                        className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#FAF8F5]"
                      >
                        <User className="w-4 h-4 text-gray-500" />
                        <span>My Account</span>
                      </Link>

                      <Link
                        to="/orders"
                        className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#FAF8F5]"
                      >
                        <Package className="w-4 h-4 text-gray-500" />
                        <span>Order History</span>
                      </Link>

                      <Link
                        to="/wishlist"
                        className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#FAF8F5]"
                      >
                        <Heart className="w-4 h-4 text-gray-500" />
                        <span>Wishlist ({wishlistItems.length})</span>
                      </Link>

                      <div className="border-t border-gray-100 my-1" />

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <div className="p-3 text-center">
                      <p className="text-xs text-gray-600 mb-2">
                        Welcome to Hydra Skincare
                      </p>
                      <Link
                        to="/auth"
                        className="block w-full py-2 bg-[#85CED1] text-[#0C241B] text-xs font-semibold rounded-lg hover:bg-[#6FBEC2] transition-colors"
                      >
                        Sign In / Register
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => dispatch(toggleCartDrawer(true))}
              className={iconButtonClass}
              aria-label={`Open Shopping Bag (${totalCartCount} items)`}
            >
              <ShoppingBag className={iconClass} strokeWidth={1.5} />
              {totalCartCount > 0 && (
                <span className={badgeClass}>
                  {totalCartCount > 99 ? "99+" : totalCartCount}
                </span>
              )}
            </button>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#25D366] transition-transform duration-200 hover:scale-110 hover:bg-[#25D366]/10"
              aria-label="Chat on WhatsApp"
              title="Chat with us on WhatsApp"
            >
              <svg
                viewBox="0 0 32 32"
                className="h-[24px] w-[24px] sm:h-[26px] sm:w-[26px] fill-current"
                aria-hidden="true"
              >
                <path d="M16.002 0C7.164 0 0 7.164 0 16.002c0 2.825.738 5.578 2.14 8.01L.07 31.93l8.13-2.132a15.93 15.93 0 0 0 7.802 2.036h.007c8.834 0 15.998-7.164 15.998-16.002 0-4.275-1.666-8.294-4.69-11.317C24.293 1.49 20.274 0 16.002 0zm0 29.336h-.006c-2.43 0-4.815-.653-6.902-1.89l-.496-.294-5.132 1.346 1.37-5.002-.323-.514c-1.36-2.164-2.077-4.67-2.077-7.242 0-7.39 6.014-13.404 13.408-13.404 3.58 0 6.945 1.395 9.476 3.928 2.532 2.532 3.926 5.898 3.926 9.48 0 7.393-6.014 13.408-13.407 13.408zm7.354-9.98c-.403-.202-2.384-1.176-2.754-1.31-.37-.135-.638-.202-.907.202-.27.404-1.042 1.31-1.277 1.58-.235.27-.47.303-.873.101-.404-.202-1.704-.628-3.245-2.003-1.198-1.07-2.007-2.39-2.242-2.794-.236-.404-.025-.622.177-.823.18-.18.403-.47.605-.706.202-.236.27-.404.404-.673.134-.27.067-.505-.034-.706-.101-.202-.907-2.187-1.244-3.003-.327-.792-.66-.684-.908-.696-.234-.012-.504-.015-.773-.015-.27 0-.706.101-1.076.505-.37.404-1.413 1.38-1.413 3.366 0 1.986 1.446 3.904 1.648 4.174.202.27 2.846 4.346 6.896 6.096.963.416 1.715.665 2.302.852.968.308 1.849.265 2.545.161.777-.116 2.384-.975 2.72-1.916.337-.942.337-1.75.236-1.918-.101-.168-.37-.27-.773-.472z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Animated Search Drawer (desktop) */}
        {searchOpen && (
          <div className="mt-3 border-t border-black/10 bg-white px-4 py-4">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto flex items-center gap-3 border-b border-black/20 focus-within:border-black pb-2"
            >
              <Search className="w-4 h-4 text-black/80" />
              <input
                type="text"
                autoFocus
                placeholder="Search natural serums, moisturizers, cleansers, or sunscreen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 text-sm bg-transparent border-none focus:outline-none text-black placeholder:text-black/45"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#85CED1] text-black text-xs font-semibold rounded-md hover:bg-[#6FBEC2]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-black/80 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-t border-black/10 bg-white px-5 pb-8 pt-4">
            <form
              onSubmit={handleSearchSubmit}
              className="mb-3 flex items-center gap-2 rounded-full border border-black/20 bg-black/5 px-4 py-2.5 focus-within:border-black"
            >
              <Search
                className="h-4 w-4 flex-shrink-0 text-black/70"
                strokeWidth={1.5}
              />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-0 flex-1 border-none bg-transparent text-sm text-black placeholder:text-black/45 focus:outline-none"
              />
             
            </form>

            <nav aria-label="Mobile">
              {mobileLinks.map((l) => {
                const active =
                  l.to === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(l.to);
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={`flex min-h-[52px] items-center justify-between border-b border-black/10 font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif] text-[14px] uppercase tracking-[0.1em] transition-colors ${
                      active
                        ? "font-semibold text-black"
                        : "font-medium text-black/80 hover:text-black"
                    }`}
                  >
                    {l.label}
                    <ChevronRight
                      className="h-4 w-4 opacity-50"
                      strokeWidth={1.5}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                to="/wishlist"
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-black/20 text-[13px] font-medium text-black hover:bg-black/5"
              >
                <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
                Wishlist ({wishlistItems.length})
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-black/20 text-[13px] font-medium text-black hover:bg-black/5"
              >
                {isDark ? (
                  <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
                ) : (
                  <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                )}
                {isDark ? "Light mode" : "Dark mode"}
              </button>
            </div>

        
          </div>
        )}
      </nav>
    </header>
  );
};
