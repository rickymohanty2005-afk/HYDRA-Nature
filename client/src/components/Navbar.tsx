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
  `relative py-1 whitespace-nowrap font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif] text-[12px] xl:text-[12.5px] font-medium uppercase tracking-[0.11em] transition-colors after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-[#85CED1] after:transition-all after:duration-300 ${
    isActive
      ? "text-[#13382B] font-semibold after:w-full"
      : "text-[#13382B]/70 hover:text-[#13382B] after:w-0 hover:after:w-full"
  }`;

const iconButtonClass =
  "relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#13382B] transition-colors hover:bg-[#85CED1]/20 hover:text-[#1E9AA3]";

const iconClass = "h-[19px] w-[19px]";

const badgeClass =
  "absolute right-0.5 top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#85CED1] px-1 text-[9.5px] font-bold leading-none text-[#0C241B]";

const mobileLinks = [
  { to: "/", label: "Home" },
  { to: "/innovation", label: "Innovation" },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
  { to: "/career", label: "Career" },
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

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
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
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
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
        className={`w-full text-[#13382B] transition-all duration-300 ${
          isTransparent
            ? "bg-transparent border-b border-transparent"
            : isScrolled
              ? "bg-white/95 backdrop-blur-md shadow-[0_10px_30px_-12px_rgba(133,206,209,0.28)] border-b border-[#85CED1]/30"
              : "bg-white border-b border-[#85CED1]/30"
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
              className="-ml-1.5 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#13382B] hover:bg-[#85CED1]/20 hover:text-[#1E9AA3] focus:outline-none lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
              ) : (
                <Menu className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
              )}
            </button>

            <div className="hidden lg:flex items-center gap-5 xl:gap-8">
              {/* <Link to="/" className={navLinkClass(location.pathname === '/')}>
                Home
              </Link> */}

              <Link
                to="/about"
                className={navLinkClass(location.pathname === "/about")}
              >
                About
              </Link>

              <Link
                to="/innovation"
                className={navLinkClass(location.pathname.toLowerCase().startsWith("/innovation"))}
              >
                Innovation
              </Link>

              <Link
                to="/shop"
                className={navLinkClass(location.pathname.startsWith("/shop"))}
              >
                Shop
              </Link>

              <Link
                to="/blog"
                className={navLinkClass(location.pathname.startsWith("/blog"))}
              >
                Blog
              </Link>

              <Link
                to="/contact"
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
              className={`w-auto select-none object-contain transition-all duration-300 ${
                isScrolled
                  ? "h-9 sm:h-10 lg:h-[44px]"
                  : "h-11 sm:h-12 lg:h-[52px]"
              } ${isDark ? "[filter:brightness(0)_invert(1)]" : "[filter:brightness(0)]"}`}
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

            <div className="relative" ref={dropdownRef}>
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
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#13382B] hover:bg-[#85CED1]/20"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          <span>Admin Dashboard</span>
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
          </div>
        </div>

        {/* Animated Search Drawer (desktop) */}
        {searchOpen && (
          <div className="mt-3 border-t border-[#85CED1]/30 bg-white px-4 py-4">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto flex items-center gap-3 border-b border-[#85CED1]/40 focus-within:border-[#85CED1] pb-2"
            >
              <Search className="w-4 h-4 text-[#13382B]/80" />
              <input
                type="text"
                autoFocus
                placeholder="Search natural serums, moisturizers, cleansers, or sunscreen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 text-sm bg-transparent border-none focus:outline-none text-[#13382B] placeholder:text-[#13382B]/45"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#85CED1] text-[#0C241B] text-xs font-semibold rounded-md hover:bg-[#6FBEC2]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[#13382B]/80 hover:text-[#13382B]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-t border-[#85CED1]/30 bg-white px-5 pb-8 pt-4">
            <form
              onSubmit={handleSearchSubmit}
              className="mb-3 flex items-center gap-2 rounded-full border border-[#85CED1]/50 bg-[#85CED1]/10 px-4 py-2.5 focus-within:border-[#1E9AA3]"
            >
              <Search
                className="h-4 w-4 flex-shrink-0 text-[#13382B]/70"
                strokeWidth={1.5}
              />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-0 flex-1 border-none bg-transparent text-sm text-[#13382B] placeholder:text-[#13382B]/45 focus:outline-none"
              />
              <button
                type="submit"
                className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1E9AA3]"
              >
                Go
              </button>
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
                    className={`flex min-h-[52px] items-center justify-between border-b border-[#85CED1]/25 font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif] text-[14px] uppercase tracking-[0.1em] transition-colors ${
                      active
                        ? "font-semibold text-[#1E9AA3]"
                        : "font-medium text-[#13382B] hover:text-[#1E9AA3]"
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
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#85CED1]/50 text-[13px] font-medium text-[#13382B] hover:bg-[#85CED1]/15"
              >
                <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
                Wishlist ({wishlistItems.length})
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#85CED1]/50 text-[13px] font-medium text-[#13382B] hover:bg-[#85CED1]/15"
              >
                {isDark ? (
                  <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
                ) : (
                  <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                )}
                {isDark ? "Light mode" : "Dark mode"}
              </button>
            </div>

            {!isAuthenticated && (
              <Link
                to="/auth"
                className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#85CED1] text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0C241B] transition-colors hover:bg-[#6FBEC2]"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};
