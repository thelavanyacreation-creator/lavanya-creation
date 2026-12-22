/**
 * Lavanya Creation — Shared Storefront Engine, Header/Footer, Cart, Wishlist & Analytics
 * Loaded across EVERY page: index, collections, product, wishlist, checkout,
 * order-confirmed, track-order, about, contact, and all 5 legal policy pages.
 */

(function () {
  "use strict";

  const cfg = window.STORE_CONFIG || {};
  const CART_KEY = cfg.cartStorageKey || "lavanya_creation_cart_v1";
  const WISHLIST_KEY = cfg.wishlistStorageKey || "lavanya_creation_wishlist_v1";
  const GIFT_WRAP_KEY = "lavanya_gift_wrap_selected_v1";
  const GIFT_MSG_KEY = "lavanya_gift_message_v1";
  const COUPON_KEY = "lavanya_applied_coupon_v1";
  const RECENT_ORDERS_KEY = cfg.ordersHistoryKey || "lavanya_orders_history_v1";
  const LAST_ORDER_KEY = cfg.lastOrderKey || "lavanya_last_order_v1";
  const ATTR_KEY = cfg.attributionKey || "lavanya_attribution_v1";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // =========================================================================
  // 1. Attribution Tracking & Conditional Meta Pixel Auto-Loader
  // =========================================================================
  function preserveAttributionParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
      const captured = {};
      let found = false;
      keys.forEach((k) => {
        const val = params.get(k);
        if (val) {
          captured[k] = val;
          found = true;
        }
      });
      if (found) {
        captured.landedAt = new Date().toISOString();
        captured.landingPage = window.location.pathname;
        sessionStorage.setItem(ATTR_KEY, JSON.stringify(captured));
      }
    } catch (e) {
      // ignore sessionStorage blocks
    }
  }

  function loadMetaPixelIfConfigured() {
    const pixelId = (cfg.META_PIXEL_ID || cfg.metaPixelId || "").trim();
    if (!pixelId) return;
    if (window.fbq) return;

    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
  }

  // =========================================================================
  // 2. Formatting & Lookup Utilities
  // =========================================================================
  function formatINR(num) {
    const n = Number(num) || 0;
    return `₹${Math.round(n).toLocaleString("en-IN")}`;
  }

  function discountPercent(price, mrp) {
    if (!mrp || mrp <= price) return 0;
    return Math.round(((mrp - price) / mrp) * 100);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getProducts() {
    return Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  }

  function getProductById(id) {
    return getProducts().find((p) => p.id === id) || null;
  }

  function getProductPrimaryImage(product) {
    if (!product || !product.images || product.images.length === 0) {
      return { src: "images/logo-sm.webp", alt: product ? product.name : "Lavanya Creation" };
    }
    const first = product.images[0];
    return typeof first === "string"
      ? { src: first, alt: product.name }
      : { src: first.src, alt: first.alt || product.name };
  }

  function getProductImages(product) {
    if (!product || !Array.isArray(product.images)) return [];
    return product.images.map((img) =>
      typeof img === "string" ? { src: img, alt: product.name } : { src: img.src, alt: img.alt || product.name }
    );
  }

  function productMatchesCategory(product, categoryId) {
    if (!categoryId || categoryId === "all") return true;
    if (categoryId === "gift-addons") return product.isAddOn === true || product.category === "gift-addons";
    if (product.category === categoryId) return true;
    if (Array.isArray(product.categories) && product.categories.includes(categoryId)) return true;
    return false;
  }

  /**
   * Always pin in-stock items at the top and push sold-out items to the bottom,
   * then sort within each group according to sortMode.
   */
  function sortProductsInStockFirst(items, sortMode = "featured") {
    return [...items].sort((a, b) => {
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      if (sortMode === "price-asc") return a.price - b.price;
      if (sortMode === "price-desc") return b.price - a.price;
      if (sortMode === "discount-desc") return discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp);
      // featured first
      const aFeat = a.isFeatured || a.featured ? 1 : 0;
      const bFeat = b.isFeatured || b.featured ? 1 : 0;
      if (aFeat !== bFeat) return bFeat - aFeat;
      return (b.reviews || 0) - (a.reviews || 0);
    });
  }

  // =========================================================================
  // 3. Persistent Cart, Gift Wrap & Wishlist State
  // =========================================================================
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart || []));
      window.dispatchEvent(new CustomEvent("lavanya:cart-changed"));
    } catch {
      // ignore storage errors
    }
  }

  function isGiftWrapSelected() {
    try {
      return localStorage.getItem(GIFT_WRAP_KEY) === "true";
    } catch {
      return false;
    }
  }

  function setGiftWrapSelected(val) {
    try {
      localStorage.setItem(GIFT_WRAP_KEY, val ? "true" : "false");
      window.dispatchEvent(new CustomEvent("lavanya:cart-changed"));
    } catch {
      // ignore
    }
  }

  function getGiftMessage() {
    try {
      return localStorage.getItem(GIFT_MSG_KEY) || "";
    } catch {
      return "";
    }
  }

  function setGiftMessage(msg) {
    try {
      localStorage.setItem(GIFT_MSG_KEY, String(msg || ""));
    } catch {}
  }

  function getAppliedCoupon() {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setAppliedCoupon(couponObj) {
    try {
      if (couponObj) localStorage.setItem(COUPON_KEY, JSON.stringify(couponObj));
      else localStorage.removeItem(COUPON_KEY);
      window.dispatchEvent(new CustomEvent("lavanya:cart-changed"));
    } catch {}
  }

  function getRecentOrders() {
    try {
      const raw = localStorage.getItem(RECENT_ORDERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveOrderToHistory(order) {
    try {
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
      const history = getRecentOrders().filter((o) => o.orderId !== order.orderId);
      history.unshift(order);
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(history.slice(0, 20)));
    } catch {}
  }

  function findOrderById(orderIdRaw) {
    const target = String(orderIdRaw || "").trim().toUpperCase().replace(/^#/, "");
    if (!target) return null;
    const historyMatch = getRecentOrders().find((o) => String(o.orderId || "").toUpperCase() === target);
    if (historyMatch) return historyMatch;
    try {
      const raw = localStorage.getItem(LAST_ORDER_KEY);
      if (raw) {
        const last = JSON.parse(raw);
        if (last && String(last.orderId || "").toUpperCase() === target) return last;
      }
    } catch {}
    return null;
  }

  function loadWishlist() {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveWishlist(list) {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(list || []));
    } catch {
      // ignore
    }
  }

  function isInWishlist(productId) {
    return loadWishlist().includes(productId);
  }

  function toggleWishlist(productId) {
    const p = getProductById(productId);
    let list = loadWishlist();
    let added = false;

    if (list.includes(productId)) {
      list = list.filter((id) => id !== productId);
      showToast(p ? `Removed "${p.name}" from Wishlist` : "Removed from Wishlist");
    } else {
      list.push(productId);
      added = true;
      showToast(p ? `♥ Saved "${p.name}" to Wishlist` : "Saved to Wishlist");
      if (window.fbq && p) {
        window.fbq("track", "AddToWishlist", { content_name: p.name, value: p.price, currency: "INR" });
      }
    }
    saveWishlist(list);
    syncWishlistUI();
    return added;
  }

  function removeFromWishlist(productId) {
    const list = loadWishlist().filter((id) => id !== productId);
    saveWishlist(list);
    syncWishlistUI();
  }

  function syncWishlistUI() {
    const list = loadWishlist();
    const count = list.length;
    $$("#wishlistCountBadge").forEach((el) => {
      el.textContent = String(count);
      el.classList.toggle("has-items", count > 0);
    });
    $$("[data-wishlist-id]").forEach((btn) => {
      const id = btn.dataset.wishlistId;
      const active = list.includes(id);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    window.dispatchEvent(new CustomEvent("lavanya:wishlist-changed", { detail: { wishlist: list } }));
  }

  function addToCart(productId, qty = 1, openDrawer = false) {
    const p = getProductById(productId);
    if (!p || !p.inStock) {
      showToast("This piece is currently sold out.");
      return false;
    }

    const cart = loadCart();
    const img = getProductPrimaryImage(p);
    const addQty = Math.max(1, Number(qty) || 1);
    const existing = cart.find((item) => item.key === p.id);

    if (existing) {
      existing.qty += addQty;
    } else {
      cart.push({
        key: p.id,
        productId: p.id,
        isGiftBox: false,
        isAddOn: !!p.isAddOn,
        isMysteryBox: !!p.isMysteryBox,
        name: p.name,
        packInfo: p.packInfo || p.styleTag,
        image: img.src,
        price: p.price,
        mrp: p.mrp,
        comboSavings: 0,
        qty: addQty,
      });
    }

    saveCart(cart);
    renderCart();
    bumpBagBadge();
    showToast(`Added "${p.name}" to your bag`);

    if (window.fbq) {
      window.fbq("track", "AddToCart", {
        content_name: p.name,
        content_ids: [p.sku || p.id],
        value: p.price * addQty,
        currency: "INR",
      });
    }

    if (openDrawer) openCartDrawer();
    return true;
  }

  function addGiftBoxBundleToCart(itemIds) {
    const picks = (itemIds || []).map(getProductById).filter(Boolean);
    if (picks.length < (cfg.giftBoxSize || 3)) return false;

    const rawTotal = picks.reduce((sum, p) => sum + p.price, 0);
    const rawMrp = picks.reduce((sum, p) => sum + p.mrp, 0);
    const pct = cfg.giftBoxDiscountPercent || 10;
    const discount = Math.round((rawTotal * pct) / 100);
    const finalPrice = rawTotal - discount;
    const bundleKey = `giftbox-${picks.map((p) => p.id).sort().join("+")}`;

    const cart = loadCart();
    const existing = cart.find((item) => item.key === bundleKey);
    const firstImg = getProductPrimaryImage(picks[0]);

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        key: bundleKey,
        productId: bundleKey,
        bundleItemIds: picks.map((p) => p.id),
        isGiftBox: true,
        name: "Custom 3-Piece Luxury Gift Box (10% OFF)",
        packInfo: picks.map((p) => p.name).join(" + "),
        image: firstImg.src,
        price: finalPrice,
        mrp: rawMrp,
        comboSavings: discount,
        qty: 1,
      });
    }

    saveCart(cart);
    renderCart();
    bumpBagBadge();
    openCartDrawer();
    showToast(`🎁 Custom Gift Box added! You saved ${formatINR(discount)}.`);
    return true;
  }

  function updateCartQty(key, delta) {
    const cart = loadCart();
    const idx = cart.findIndex((item) => item.key === key);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart(cart);
    renderCart();
  }

  function removeCartItem(key) {
    const cart = loadCart().filter((item) => item.key !== key);
    saveCart(cart);
    renderCart();
  }

  function getCartMetrics() {
    const cart = loadCart();
    let itemCount = 0;
    let mrpTotal = 0;
    let saleTotal = 0;
    let explicitComboSavings = 0;
    let regularGiftQty = 0;
    let regularGiftSubtotal = 0;

    cart.forEach((item) => {
      const q = Number(item.qty) || 1;
      const p = Number(item.price) || 0;
      const m = Number(item.mrp) || p;
      itemCount += q;
      mrpTotal += m * q;
      saleTotal += p * q;
      explicitComboSavings += (Number(item.comboSavings) || 0) * q;

      if (!item.isGiftBox && !item.isAddOn) {
        regularGiftQty += q;
        regularGiftSubtotal += p * q;
      }
    });

    // Automatic 10% bundle discount detection when shopper picks >= 3 single items for a Gift Box
    const bundlePct = Number(cfg.giftBoxDiscountPercent) || 10;
    const bundleMin = Number(cfg.giftBoxSize) || 3;
    const autoBundleDiscount =
      regularGiftQty >= bundleMin ? Math.round((regularGiftSubtotal * bundlePct) / 100) : 0;
    const bundleDiscountTotal = explicitComboSavings + autoBundleDiscount;

    // Coupon discount applied after auto-bundle discount
    const netMerchSubtotal = Math.max(0, saleTotal - autoBundleDiscount);
    const activeCoupon = getAppliedCoupon();
    let couponDiscount = 0;
    if (activeCoupon && activeCoupon.value > 0) {
      couponDiscount = Math.round((netMerchSubtotal * Number(activeCoupon.value)) / 100);
    }

    const wrapSelected = isGiftWrapSelected() && cart.length > 0;
    const giftWrapFee = wrapSelected ? (Number(cfg.GIFT_WRAP_FEE) || 49) : 0;
    const mrpSavings = Math.max(0, mrpTotal - saleTotal);
    const grandTotal = Math.max(0, netMerchSubtotal - couponDiscount + giftWrapFee);

    return {
      itemCount,
      mrpTotal,
      saleTotal,
      explicitComboSavings,
      autoBundleDiscount,
      bundleDiscountTotal,
      couponDiscount,
      giftWrapFee,
      wrapSelected,
      mrpSavings,
      comboSavings: bundleDiscountTotal,
      grandTotal,
    };
  }

  function bumpBagBadge() {
    $$("#bagCountBadge").forEach((badge) => {
      badge.classList.remove("bump");
      void badge.offsetWidth;
      badge.classList.add("bump");
    });
  }

  // =========================================================================
  // 4. Reusable Toast, Card Renderer & Quick View
  // =========================================================================
  let toastTimer = null;
  function showToast(message) {
    let toast = $("#toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
  }

  function createProductCardHTML(p) {
    const pct = discountPercent(p.price, p.mrp);
    const savings = Math.max(0, (p.mrp || p.price) - p.price);
    const primary = getProductPrimaryImage(p);
    const secondary = getProductImages(p)[1] || null;
    const wishlisted = isInWishlist(p.id);

    let badgeHtml = `<span class="badge-style">${escapeHtml(p.styleTag)}</span>`;
    if (!p.inStock) {
      badgeHtml = `<span class="badge-soldout">Sold Out</span>`;
    } else if (p.isMysteryBox) {
      badgeHtml = `<span class="badge-mystery">Mystery Box ✨</span>`;
    } else if (p.isAddOn) {
      badgeHtml = `<span class="badge-addon">Gift Add-On</span>`;
    }

    return `
      <article class="product-card ${!p.inStock ? "is-sold-out" : ""}" data-id="${escapeHtml(p.id)}">
        <div class="product-media">
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="block" style="width:100%;height:100%;display:block;">
            <img
              class="img-primary"
              src="${escapeHtml(primary.src)}"
              alt="${escapeHtml(primary.alt)}"
              loading="lazy"
              width="800"
              height="1000"
            />
            ${
              secondary
                ? `<img
                    class="img-secondary"
                    src="${escapeHtml(secondary.src)}"
                    alt="${escapeHtml(secondary.alt)}"
                    loading="lazy"
                    width="800"
                    height="1000"
                  />`
                : ""
            }
          </a>

          <div class="product-badges">
            ${badgeHtml}
            ${pct > 0 ? `<span class="badge-off">${pct}% OFF</span>` : ""}
          </div>

          <button
            type="button"
            class="wishlist-heart-btn ${wishlisted ? "active" : ""}"
            data-action="toggle-wishlist"
            data-wishlist-id="${escapeHtml(p.id)}"
            data-id="${escapeHtml(p.id)}"
            aria-label="Save ${escapeHtml(p.name)} to wishlist"
            aria-pressed="${wishlisted ? "true" : "false"}"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>

          <button
            type="button"
            class="quick-view-trigger"
            data-action="quick-view"
            data-id="${escapeHtml(p.id)}"
          >
            Quick View &amp; Care
          </button>
        </div>

        <div class="product-body">
          <div class="rating-row">
            <div class="stars" aria-label="Rated ${p.rating || 4.9} out of 5">
              ★ ${(p.rating || 4.9).toFixed(1)} <span>(${p.reviews || 32})</span>
            </div>
            <span class="free-ship-micro">✓ Free Delivery</span>
          </div>

          <h3 class="product-title">
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="product-title-link">
              ${escapeHtml(p.name)}
            </a>
          </h3>
          <p class="product-pack">${escapeHtml(p.packInfo || p.styleTag)}</p>

          <div class="price-row">
            <span class="price-sale">${formatINR(p.price)}</span>
            ${p.mrp > p.price ? `<span class="price-mrp">${formatINR(p.mrp)}</span>` : ""}
            ${savings > 0 ? `<span class="price-save">Save ${formatINR(savings)}</span>` : ""}
          </div>

          <div class="card-actions">
            <button
              type="button"
              class="btn-card-add"
              data-action="add-to-cart"
              data-id="${escapeHtml(p.id)}"
              ${!p.inStock ? "disabled" : ""}
            >
              ${p.inStock ? "Add to Cart" : "Sold Out"}
            </button>
            <button
              type="button"
              class="btn-card-qv"
              data-action="quick-view"
              data-id="${escapeHtml(p.id)}"
            >
              Inspect
            </button>
          </div>
        </div>
      </article>
    `;
  }

  // =========================================================================
  // 5. Shared Shell Injection: Announcement Bar, Header, Mobile Drawer, Footer,
  //    Cart Drawer & Quick View Modal
  // =========================================================================
  function getActiveNavKey() {
    const file = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    return file === "" ? "index.html" : file;
  }

  function injectSharedHeader() {
    const target = $("#sharedHeaderMount");
    if (!target) return;

    const currentPage = getActiveNavKey();
    const navItems = [
      { href: "index.html", label: "Home" },
      { href: "collections.html", label: "Collections" },
      { href: "track-order.html", label: "Track Order" },
      { href: "about.html", label: "About Us" },
      { href: "contact.html", label: "Contact" },
    ];

    target.innerHTML = `
      <!-- Top Marquee Banner -->
      <div class="announcement-bar" role="region" aria-label="Store announcements">
        <div class="marquee-track">
          <span class="marquee-item">✨ FREE Shipping on ALL Orders Across India • Traditional, Oxidized &amp; Anti-Tarnish Jewellery • UPI &amp; COD Available ✨</span>
          <span class="marquee-item">✨ FREE Shipping on ALL Orders Across India • Traditional, Oxidized &amp; Anti-Tarnish Jewellery • UPI &amp; COD Available ✨</span>
          <span class="marquee-item">✨ FREE Shipping on ALL Orders Across India • Traditional, Oxidized &amp; Anti-Tarnish Jewellery • UPI &amp; COD Available ✨</span>
        </div>
      </div>

      <!-- Sticky Glassmorphic Header -->
      <header class="site-header" id="siteHeader">
        <div class="container header-inner">
          <div style="display:flex; align-items:center; gap:10px;">
            <button type="button" class="mobile-menu-trigger" id="mobileMenuTrigger" aria-label="Open navigation menu">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>

            <a href="index.html" class="brand-link" aria-label="${escapeHtml(cfg.STORE_NAME)} Home">
              <img src="images/logo-sm.webp" alt="Lavanya Creation circular rose-gold emblem logo" class="brand-logo" width="52" height="52" />
              <div class="brand-text">
                <span class="brand-name">Lavanya <span>Creation</span></span>
                <span class="brand-sub">${escapeHtml(cfg.TAGLINE)}</span>
              </div>
            </a>
          </div>

          <!-- Live Instant Search -->
          <div class="search-wrap" role="search">
            <form class="search-input-box" id="headerSearchForm">
              <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.3-4.3"></path>
              </svg>
              <label for="liveSearchInput" class="sr-only">What are you looking for?</label>
              <input
                type="search"
                id="liveSearchInput"
                placeholder="What are you looking for?"
                autocomplete="off"
              />
              <button type="button" class="search-clear" id="searchClearBtn" aria-label="Clear search">×</button>
            </form>
            <div class="search-dropdown" id="searchDropdown" aria-live="polite"></div>
          </div>

          <!-- Nav + Wishlist + Bag -->
          <div class="header-actions">
            <nav class="desktop-nav" aria-label="Primary navigation">
              ${navItems
                .map(
                  (item) =>
                    `<a href="${item.href}" class="${currentPage === item.href ? "active" : ""}">${item.label}</a>`
                )
                .join("")}
            </nav>

            <a href="login.html" class="account-trigger" id="headerAccountLink" aria-label="Customer Sign In or My Account">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <span class="account-label" id="headerAccountLabel">Login</span>
            </a>

            <button type="button" class="header-logout-btn" id="headerLogoutBtn" style="display:none;" aria-label="Log out">
              Logout
            </button>

            <a href="wishlist.html" class="wishlist-trigger" aria-label="View saved wishlist items">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              <span class="wishlist-label">Wishlist</span>
              <span class="wishlist-count" id="wishlistCountBadge">0</span>
            </a>

            <button type="button" class="bag-trigger" id="bagTriggerBtn" aria-label="Open shopping bag">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                <path d="M3 6h18"></path>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
              <span>Bag</span>
              <span class="bag-count" id="bagCountBadge">0</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Mobile Navigation Drawer -->
      <div class="mobile-nav-backdrop" id="mobileNavBackdrop"></div>
      <aside class="mobile-nav-drawer" id="mobileNavDrawer" role="dialog" aria-modal="true" aria-label="Mobile menu">
        <div class="mobile-drawer-head">
          <div class="brand-link">
            <img src="images/logo-sm.webp" alt="Lavanya Creation" class="brand-logo" width="40" height="40" />
            <div class="brand-text">
              <span class="brand-name" style="font-size:18px;">Lavanya <span>Creation</span></span>
              <span class="brand-sub">${escapeHtml(cfg.TAGLINE)}</span>
            </div>
          </div>
          <button type="button" class="cart-close" id="mobileNavCloseBtn" aria-label="Close navigation menu">×</button>
        </div>

        <nav class="mobile-drawer-links" aria-label="Mobile navigation">
          ${navItems.map((item) => `<a href="${item.href}"><span>${item.label}</span><span>→</span></a>`).join("")}
          <a href="login.html" id="mobileAccountLink"><span>🔑 Login / Create Account</span><span>→</span></a>
          <button type="button" id="mobileLogoutBtn" style="display:none; width:100%; justify-content:space-between; align-items:center; padding:12px 14px; border-radius:12px; border:1px solid #e6a3a3; background:#fdecec; color:#8f1d1d; font-family:var(--font-sans); font-size:14px; font-weight:700; cursor:pointer;">
            <span>Sign Out</span><span>→</span>
          </button>
          <a href="cart.html"><span>🛒 Shopping Bag</span><span>→</span></a>
          <a href="wishlist.html"><span>♥ My Wishlist</span><span>→</span></a>
          <a href="checkout.html" data-checkout-gate="true"><span>⚡ Secure Checkout</span><span>→</span></a>
        </nav>

        <div class="mobile-drawer-foot">
          <p style="margin:0 0 6px;">📍 ${escapeHtml(cfg.LOCATION)}</p>
          <p style="margin:0;">Free Pan-India Shipping • ${escapeHtml(cfg.INSTAGRAM)}</p>
        </div>
      </aside>
    `;
  }

  function injectSharedFooter() {
    const target = $("#sharedFooterMount");
    if (!target) return;

    target.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="footer-brand">
                <img src="images/logo.webp" alt="Lavanya Creation Emblem Logo" width="62" height="62" loading="lazy" />
                <div>
                  <h2>${escapeHtml(cfg.STORE_NAME)}</h2>
                  <p>${escapeHtml(cfg.TAGLINE)}</p>
                </div>
              </div>
              <p style="font-size:13.5px; max-width:390px; margin:0;">
                Indian D2C jewellery &amp; hair-couture boutique delivering handpicked elegance, signature gift-ready packaging, and complimentary Pan-India shipping on every single order.
              </p>
              <div class="legal-badge-notice">
                ${escapeHtml(cfg.BILLING_NOTICE)}
              </div>
            </div>

            <div class="footer-col">
              <h3>Explore Store</h3>
              <ul class="footer-links">
                <li><a href="index.html">Home Showcase</a></li>
                <li><a href="collections.html">All Collections</a></li>
                <li><a href="collections.html?category=gift-hampers">Gift Hampers &amp; Mystery Box</a></li>
                <li><a href="wishlist.html">Saved Wishlist</a></li>
                <li><a href="track-order.html">Track Your Order</a></li>
                <li><a href="about.html">Our Kolkata Story</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h3>Legal Policies</h3>
              <ul class="footer-links">
                <li><a href="shipping-policy.html">Shipping Policy</a></li>
                <li><a href="refund-policy.html">Refund &amp; Return Policy</a></li>
                <li><a href="cancellation-policy.html">Cancellation Policy</a></li>
                <li><a href="privacy-policy.html">Privacy Policy</a></li>
                <li><a href="terms-of-service.html">Terms of Service</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h3>Concierge &amp; Care</h3>
              <ul class="footer-links">
                <li>
                  <a href="${escapeHtml(cfg.INSTAGRAM_URL)}" target="_blank" rel="noopener noreferrer">
                    Instagram: ${escapeHtml(cfg.INSTAGRAM)}
                  </a>
                </li>
                <li>
                  <a href="mailto:${escapeHtml(cfg.EMAIL)}">
                    Email: ${escapeHtml(cfg.EMAIL)}
                  </a>
                </li>
                <li><a href="contact.html">Contact Support</a></li>
                <li>Studio: ${escapeHtml(cfg.LOCATION)}</li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© 2026 Lavanya Creation — Owned &amp; Operated by Urban Store. All Rights Reserved.</span>
            <span>Free Pan-India Shipping • Static Edge Storefront</span>
          </div>
        </div>
      </footer>
    `;
  }

  function ensureSharedModalsAndDrawer() {
    if (!$("#quickViewModal")) {
      const qv = document.createElement("div");
      qv.className = "modal-backdrop";
      qv.id = "quickViewModal";
      qv.setAttribute("role", "dialog");
      qv.setAttribute("aria-modal", "true");
      qv.setAttribute("aria-label", "Product Quick View");
      qv.innerHTML = `
        <div class="modal-card">
          <button type="button" class="modal-close" id="quickViewCloseBtn" aria-label="Close quick view">×</button>
          <div class="qv-body" id="quickViewBody"></div>
        </div>
      `;
      document.body.appendChild(qv);
    }

    if (!$("#cartDrawer")) {
      const backdrop = document.createElement("div");
      backdrop.className = "drawer-backdrop";
      backdrop.id = "cartBackdrop";

      const drawer = document.createElement("aside");
      drawer.className = "cart-drawer";
      drawer.id = "cartDrawer";
      drawer.setAttribute("role", "dialog");
      drawer.setAttribute("aria-modal", "true");
      drawer.setAttribute("aria-label", "Shopping Bag");
      drawer.innerHTML = `
        <div class="cart-header">
          <h2>Your Shopping Bag</h2>
          <button type="button" class="cart-close" id="cartCloseBtn" aria-label="Close shopping bag">×</button>
        </div>

        <div class="cart-free-shipping-bar">
          🎉 You unlocked FREE Shipping!
        </div>

        <div class="cart-items" id="cartItemsContainer"></div>

        <div class="cart-footer" id="cartFooter">
          <div class="cart-giftwrap-row">
            <label for="drawerGiftWrapToggle">
              <input type="checkbox" id="drawerGiftWrapToggle" />
              <span>🎁 Add Luxury Gift Wrap</span>
            </label>
            <strong>+${formatINR(cfg.GIFT_WRAP_FEE || 49)}</strong>
          </div>

          <div class="cart-totals">
            <div class="cart-totals-row">
              <span>Bag Subtotal</span>
              <strong id="cartSubtotal">₹0</strong>
            </div>
            <div class="cart-totals-row" id="cartBundleRow" style="display:none; color:#147a55;">
              <span>3-Item Gift Box Discount</span>
              <strong id="cartBundleVal">−₹0</strong>
            </div>
            <div class="cart-totals-row" id="cartGiftWrapRow" style="display:none;">
              <span>Signature Gift Wrap</span>
              <strong id="cartGiftWrapVal">+₹49</strong>
            </div>
            <div class="cart-totals-row" id="cartSavingsRow" style="display:none; color:#147a55;">
              <span>Total Savings</span>
              <strong id="cartSavingsVal">−₹0</strong>
            </div>
            <div class="cart-totals-row free">
              <span>Pan-India Shipping</span>
              <strong>FREE (₹0)</strong>
            </div>
            <div class="cart-totals-row grand">
              <span>Grand Total</span>
              <span id="cartGrandTotal">₹0</span>
            </div>
          </div>

          <div class="cart-checkout-btns" style="display:flex; flex-direction:column; gap:8px;">
            <a href="checkout.html" class="btn btn-plum" id="checkoutBtn" style="width:100%; justify-content:center; text-decoration:none;">
              ⚡ Proceed to Checkout →
            </a>
            <a href="cart.html" class="btn btn-outline-plum" id="viewFullCartBtn" style="width:100%; justify-content:center; text-decoration:none;">
              🛍️ View Full Cart &amp; Gift Options
            </a>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);
    }
  }

  // =========================================================================
  // 6. Cart Drawer, Quick View & Search Interactivity
  // =========================================================================
  function renderCart() {
    const container = $("#cartItemsContainer");
    const footer = $("#cartFooter");
    const metrics = getCartMetrics();
    const cart = loadCart();

    $$("#bagCountBadge").forEach((el) => (el.textContent = String(metrics.itemCount)));

    const wrapCheckbox = $("#drawerGiftWrapToggle");
    if (wrapCheckbox) wrapCheckbox.checked = isGiftWrapSelected();

    if (!container || !footer) return;

    if (cart.length === 0) {
      footer.style.display = "none";
      container.innerHTML = `
        <div class="cart-empty">
          <div style="font-size:40px; margin-bottom:10px;">🛍️</div>
          <h3 style="font-family:var(--font-serif); font-size:24px; color:var(--plum-deep); margin:0 0 6px;">Your Bag is Empty</h3>
          <p style="font-size:13.5px; color:var(--ink-muted); margin:0 0 18px;">
            Add jewellery or hair couture pieces and enjoy FREE Pan-India shipping!
          </p>
          <a href="collections.html" class="btn btn-plum" id="browseEmptyCartBtn">
            Browse Collections
          </a>
        </div>
      `;
      return;
    }

    footer.style.display = "block";
    container.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-item" data-key="${escapeHtml(item.key)}">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" width="72" height="86" />
        <div class="cart-item-info">
          <h4 class="cart-item-title">${escapeHtml(item.name)}</h4>
          <p class="cart-item-sub">${escapeHtml(item.packInfo || "")}</p>
          <div class="cart-item-controls">
            <div class="qty-box">
              <button type="button" data-action="cart-dec" data-key="${escapeHtml(item.key)}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-action="cart-inc" data-key="${escapeHtml(item.key)}" aria-label="Increase quantity">+</button>
            </div>
            <div>
              <strong style="color:var(--plum-deep); font-size:14.5px;">${formatINR(item.price * item.qty)}</strong>
              <button type="button" class="remove-link" data-action="cart-remove" data-key="${escapeHtml(item.key)}" style="margin-left:8px;">Remove</button>
            </div>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    $("#cartSubtotal").textContent = formatINR(metrics.saleTotal);
    $("#cartGrandTotal").textContent = formatINR(metrics.grandTotal);

    const bundleRow = $("#cartBundleRow");
    if (bundleRow) {
      bundleRow.style.display = metrics.autoBundleDiscount > 0 ? "flex" : "none";
      $("#cartBundleVal").textContent = `−${formatINR(metrics.autoBundleDiscount)}`;
    }

    const wrapRow = $("#cartGiftWrapRow");
    if (wrapRow) {
      wrapRow.style.display = metrics.wrapSelected ? "flex" : "none";
      $("#cartGiftWrapVal").textContent = `+${formatINR(metrics.giftWrapFee)}`;
    }

    const savingsRow = $("#cartSavingsRow");
    const totalSaved = metrics.mrpSavings + metrics.bundleDiscountTotal + metrics.couponDiscount;
    if (savingsRow) {
      if (totalSaved > 0) {
        savingsRow.style.display = "flex";
        $("#cartSavingsVal").textContent = `−${formatINR(totalSaved)}`;
      } else {
        savingsRow.style.display = "none";
      }
    }
  }

  function openCartDrawer() {
    $("#cartDrawer")?.classList.add("open");
    $("#cartBackdrop")?.classList.add("open");
    document.body.classList.add("modal-open");
  }

  function closeCartDrawer() {
    $("#cartDrawer")?.classList.remove("open");
    $("#cartBackdrop")?.classList.remove("open");
    if (!$("#quickViewModal")?.classList.contains("open")) {
      document.body.classList.remove("modal-open");
    }
  }

  function openMobileDrawer() {
    $("#mobileNavDrawer")?.classList.add("open");
    $("#mobileNavBackdrop")?.classList.add("open");
    document.body.classList.add("modal-open");
  }

  function closeMobileDrawer() {
    $("#mobileNavDrawer")?.classList.remove("open");
    $("#mobileNavBackdrop")?.classList.remove("open");
    document.body.classList.remove("modal-open");
  }

  function openQuickView(productId) {
    const p = getProductById(productId);
    const modal = $("#quickViewModal");
    const body = $("#quickViewBody");
    if (!p || !modal || !body) return;

    const pct = discountPercent(p.price, p.mrp);
    const savings = Math.max(0, (p.mrp || p.price) - p.price);
    const imgs = getProductImages(p);
    const first = imgs[0] || { src: "images/logo-sm.webp", alt: p.name };
    const wishlisted = isInWishlist(p.id);

    body.innerHTML = `
      <div class="qv-gallery">
        <div class="qv-main-img-wrap" id="qvZoomStage" title="Click to toggle zoom">
          <img id="qvMainImg" src="${escapeHtml(first.src)}" alt="${escapeHtml(first.alt)}" />
          <span class="qv-zoom-tip">Tap or click to zoom 🔍</span>
        </div>
        ${
          imgs.length > 1
            ? `<div class="qv-thumbs">
                ${imgs
                  .map(
                    (img, i) => `
                  <button type="button" class="qv-thumb ${i === 0 ? "active" : ""}" data-qv-idx="${i}" aria-label="View image ${i + 1}">
                    <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" />
                  </button>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div class="qv-info">
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
          <span class="${p.isMysteryBox ? "badge-mystery" : "badge-style"}">${escapeHtml(p.styleTag)}</span>
          ${pct > 0 ? `<span class="badge-off">${pct}% OFF</span>` : ""}
        </div>

        <h2>${escapeHtml(p.name)}</h2>
        <div style="font-size:13px; color:var(--ink-muted); margin-bottom:10px;">
          <span class="stars">★ ${(p.rating || 4.9).toFixed(1)}</span> • ${p.reviews || 32} verified reviews • ${escapeHtml(p.packInfo || "")}
        </div>

        <div class="qv-price-wrap">
          <span class="qv-price-sale">${formatINR(p.price)}</span>
          ${p.mrp > p.price ? `<span class="qv-price-mrp">${formatINR(p.mrp)}</span>` : ""}
          ${savings > 0 ? `<span class="qv-save-tag">Save ${formatINR(savings)}</span>` : ""}
        </div>

        <div class="qv-free-badge">
          🚚 FREE Pan-India Shipping • Dispatched in 24–48 hrs from Kolkata
        </div>

        <p style="font-size:13.5px; color:var(--ink-secondary); margin:0 0 12px; line-height:1.55;">
          ${escapeHtml(p.description)}
        </p>

        <div class="qv-detail-block">
          <h4>Jewellery Care Tips</h4>
          <p>${escapeHtml(p.careTips)}</p>
        </div>

        <div class="qv-cta-stack" style="margin-top:14px;">
          <div class="qv-cta-row">
            <button type="button" class="btn btn-plum" data-action="qv-add-cart" data-id="${escapeHtml(p.id)}" ${!p.inStock ? "disabled" : ""}>
              ${p.inStock ? "Add to Cart" : "Sold Out"}
            </button>
            <button type="button" class="btn btn-rosegold" data-action="qv-buy-now" data-id="${escapeHtml(p.id)}" ${!p.inStock ? "disabled" : ""}>
              ${p.inStock ? "⚡ Buy Now" : "Sold Out"}
            </button>
          </div>
          <div class="qv-cta-row">
            <button type="button" class="btn btn-outline-plum" data-action="toggle-wishlist" data-wishlist-id="${escapeHtml(p.id)}" data-id="${escapeHtml(p.id)}">
              ${wishlisted ? "♥ Saved" : "♡ Wishlist"}
            </button>
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-plum" style="justify-content:center; text-decoration:none;">
              Full Details →
            </a>
          </div>
        </div>
      </div>
    `;

    setupQuickViewZoom(imgs);
    modal.classList.add("open");
    document.body.classList.add("modal-open");
    $("#searchDropdown")?.classList.remove("open");
  }

  function closeQuickView() {
    $("#quickViewModal")?.classList.remove("open");
    if (!$("#cartDrawer")?.classList.contains("open")) {
      document.body.classList.remove("modal-open");
    }
  }

  function setupQuickViewZoom(imgs) {
    const stage = $("#qvZoomStage");
    const mainImg = $("#qvMainImg");
    if (stage && mainImg) {
      stage.addEventListener("mousemove", (e) => {
        if (!stage.classList.contains("zoomed")) return;
        const rect = stage.getBoundingClientRect();
        mainImg.style.transformOrigin = `${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`;
      });
      stage.addEventListener("click", (e) => {
        const rect = stage.getBoundingClientRect();
        mainImg.style.transformOrigin = `${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`;
        stage.classList.toggle("zoomed");
      });
      stage.addEventListener("mouseleave", () => stage.classList.remove("zoomed"));
    }

    $$(".qv-thumb").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.qvIdx);
        const target = imgs[idx];
        if (target && mainImg) {
          mainImg.src = target.src;
          mainImg.alt = target.alt;
          $$(".qv-thumb").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
        }
      });
    });
  }

  function setupLiveSearch() {
    const input = $("#liveSearchInput");
    const clearBtn = $("#searchClearBtn");
    const dropdown = $("#searchDropdown");
    const form = $("#headerSearchForm");
    if (!input || !dropdown) return;

    function updateDropdown(term) {
      const q = (term || "").trim().toLowerCase();
      clearBtn?.classList.toggle("visible", q.length > 0);
      if (!q) {
        dropdown.classList.remove("open");
        dropdown.innerHTML = "";
        return;
      }

      const matches = sortProductsInStockFirst(
        getProducts().filter((p) =>
          `${p.name} ${p.styleTag} ${p.description} ${p.category}`.toLowerCase().includes(q)
        )
      ).slice(0, 6);

      if (matches.length === 0) {
        dropdown.innerHTML = `<div style="padding:14px; text-align:center; font-size:13px; color:var(--ink-muted);">No matching jewellery found for "${escapeHtml(term)}".</div>`;
      } else {
        dropdown.innerHTML = matches
          .map((p) => {
            const img = getProductPrimaryImage(p);
            return `
            <a class="search-hit" href="product.html?id=${encodeURIComponent(p.id)}">
              <img src="${escapeHtml(img.src)}" alt="${escapeHtml(p.name)}" width="46" height="46" />
              <div>
                <div class="search-hit-title">${escapeHtml(p.name)}</div>
                <div class="search-hit-sub">${escapeHtml(p.styleTag)} • ${p.inStock ? "In Stock" : "Sold Out"}</div>
              </div>
              <span class="search-hit-price">${formatINR(p.price)}</span>
            </a>
          `;
          })
          .join("");
      }
      dropdown.classList.add("open");
    }

    input.addEventListener("input", () => updateDropdown(input.value));
    input.addEventListener("focus", () => {
      if (input.value.trim()) updateDropdown(input.value);
    });

    clearBtn?.addEventListener("click", () => {
      input.value = "";
      updateDropdown("");
      input.focus();
    });

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) {
        window.location.href = `collections.html?search=${encodeURIComponent(q)}`;
      }
    });
  }

  // =========================================================================
  // 7. Global Delegated Events
  // =========================================================================
  function bindGlobalEvents() {
    window.addEventListener("scroll", () => {
      $("#siteHeader")?.classList.toggle("scrolled", window.scrollY > 12);
    }, { passive: true });

    $("#bagTriggerBtn")?.addEventListener("click", openCartDrawer);
    $("#cartCloseBtn")?.addEventListener("click", closeCartDrawer);
    $("#cartBackdrop")?.addEventListener("click", closeCartDrawer);
    $("#quickViewCloseBtn")?.addEventListener("click", closeQuickView);
    $("#mobileMenuTrigger")?.addEventListener("click", openMobileDrawer);
    $("#mobileNavCloseBtn")?.addEventListener("click", closeMobileDrawer);
    $("#mobileNavBackdrop")?.addEventListener("click", closeMobileDrawer);

    $("#quickViewModal")?.addEventListener("click", (e) => {
      if (e.target.id === "quickViewModal") closeQuickView();
    });

    $("#drawerGiftWrapToggle")?.addEventListener("change", (e) => {
      setGiftWrapSelected(e.target.checked);
      renderCart();
    });

    $("#checkoutBtn")?.addEventListener("click", async (e) => {
      e.preventDefault();
      if (loadCart().length === 0) {
        showToast("Your shopping bag is empty! Add a piece first.");
        return;
      }
      await proceedToCheckout("/checkout");
    });

    $("#headerLogoutBtn")?.addEventListener("click", performLogout);
    $("#mobileLogoutBtn")?.addEventListener("click", performLogout);

    document.querySelectorAll('[data-checkout-gate="true"]').forEach((el) => {
      el.addEventListener("click", async (e) => {
        e.preventDefault();
        closeMobileDrawer();
        await proceedToCheckout("/checkout");
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeQuickView();
        closeCartDrawer();
        closeMobileDrawer();
        $("#searchDropdown")?.classList.remove("open");
      }
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) {
        $("#searchDropdown")?.classList.remove("open");
      }

      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;

      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;
      const key = actionEl.dataset.key;

      switch (action) {
        case "add-to-cart":
          if (addToCart(id, 1, false)) {
            actionEl.classList.add("added");
            const prevText = actionEl.textContent;
            actionEl.textContent = "✓ Added";
            setTimeout(() => {
              actionEl.classList.remove("added");
              actionEl.textContent = prevText.includes("Add") ? prevText : "Add to Cart";
            }, 1300);
          }
          break;

        case "toggle-wishlist":
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist(id);
          if (actionEl.closest(".qv-info") || actionEl.id === "pdpWishlistBtn") {
            const active = isInWishlist(id);
            actionEl.textContent = active ? "♥ Saved in Wishlist" : "♡ Add to Wishlist";
          }
          break;

        case "quick-view":
          e.preventDefault();
          openQuickView(id);
          break;

        case "qv-add-cart":
          addToCart(id, 1, false);
          closeQuickView();
          openCartDrawer();
          break;

        case "qv-buy-now":
          if (addToCart(id, 1, false)) {
            closeQuickView();
            proceedToCheckout("/checkout");
          }
          break;

        case "cart-inc":
          updateCartQty(key, 1);
          break;

        case "cart-dec":
          updateCartQty(key, -1);
          break;

        case "cart-remove":
          removeCartItem(key);
          break;
      }
    });
  }

  async function fetchAuthSession() {
    try {
      const resp = await fetch("/api/auth/session", {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      if (!resp.ok) return { user: null, session: null };
      const data = await resp.json();
      return data && data.user ? data : { user: null, session: null };
    } catch {
      return { user: null, session: null };
    }
  }

  async function proceedToCheckout(nextPath = "/checkout") {
    const data = await fetchAuthSession();
    if (data && data.user) {
      if (!data.user.emailVerified) {
        showToast("Please verify your email with the 6-digit OTP before checkout — your bag items stay saved!");
        window.location.href = `/login?verify=email&next=${encodeURIComponent(nextPath)}`;
        return false;
      }
      window.location.href = nextPath;
      return true;
    }
    showToast("Please sign in to proceed to checkout — your bag items stay saved!");
    window.location.href = `/login?next=${encodeURIComponent(nextPath)}`;
    return false;
  }

  async function performLogout() {
    try {
      await fetch("/api/auth/sign-out", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } catch {}
    await syncAuthHeaderUI();
    showToast("Logged out successfully.");
    const path = window.location.pathname.toLowerCase();
    if (path.includes("checkout")) {
      window.location.replace("/login?next=/checkout");
    } else if (path.includes("account")) {
      window.location.reload();
    }
  }

  async function syncAuthHeaderUI() {
    const data = await fetchAuthSession();
    const user = data && data.user ? data.user : null;
    const link = $("#headerAccountLink");
    const label = $("#headerAccountLabel");
    const logoutBtn = $("#headerLogoutBtn");
    const mob = $("#mobileAccountLink");
    const mobLogout = $("#mobileLogoutBtn");

    if (user && link && label) {
      const firstName = String(user.name || user.email || "Account").trim().split(/\s+/)[0];
      link.href = "account.html";
      label.textContent = `My Account (${firstName})`;
      link.classList.add("signed-in");
      link.title = `Signed in as ${user.email || firstName}`;
      if (logoutBtn) logoutBtn.style.display = "inline-flex";
    } else if (link && label) {
      link.href = "login.html";
      label.textContent = "Login";
      link.classList.remove("signed-in");
      link.title = "Sign in or create an account";
      if (logoutBtn) logoutBtn.style.display = "none";
    }

    if (mob) {
      const first = mob.querySelector("span");
      if (user) {
        mob.href = "account.html";
        if (first) {
          first.textContent = `👤 My Account (${String(user.name || user.email).trim().split(/\s+/)[0]})`;
        }
      } else {
        mob.href = "login.html";
        if (first) first.textContent = "🔑 Login / Create Account";
      }
    }
    if (mobLogout) {
      mobLogout.style.display = user ? "flex" : "none";
    }
    return data;
  }

  async function syncProductsFromApi() {
    try {
      const resp = await fetch("/api/products", {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      if (Array.isArray(data.products) && data.products.length > 0) {
        window.PRODUCTS = data.products;
        window.dispatchEvent(new CustomEvent("lavanya:products-loaded", { detail: { products: data.products } }));
        return data.products;
      }
    } catch {}
    return null;
  }

  function extractAuthError(data, status, fallbackMsg) {
    const code = String(data?.code || data?.error?.code || "").toUpperCase();
    const rawMsg =
      (typeof data?.message === "string" && data.message) ||
      (typeof data?.error === "string" && data.error) ||
      (typeof data?.error?.message === "string" && data.error.message) ||
      "";
    if (status === 429 || code.includes("RATE_LIMIT")) {
      return {
        code: code || "RATE_LIMITED",
        message: rawMsg || "Too many requests right now. Please wait 60 seconds and try again.",
      };
    }
    if (code === "EMAIL_NOT_VERIFIED") {
      return {
        code,
        message: rawMsg || "Please verify your email address with the 6-digit OTP code before signing in.",
      };
    }
    if (code === "INVALID_OTP") {
      return {
        code,
        message: "Invalid 6-digit verification code. Please check the email and try again.",
      };
    }
    if (code === "OTP_EXPIRED") {
      return {
        code,
        message: "Your verification code has expired (codes last 5 minutes). Click Resend Code for a fresh OTP.",
      };
    }
    if (code === "TOO_MANY_ATTEMPTS") {
      return {
        code,
        message: "Too many incorrect attempts for this code. Click Resend Code to request a new 6-digit OTP.",
      };
    }
    return {
      code: code || (status ? `HTTP_${status}` : "NETWORK_ERROR"),
      message: rawMsg || fallbackMsg || (status ? `Request failed (HTTP ${status}).` : "Network error reaching authentication service."),
    };
  }

  async function postAuthJson(endpoint, payload) {
    try {
      const resp = await fetch(`/api/auth/${String(endpoint || "").replace(/^\/+/, "")}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload || {}),
      });
      const text = await resp.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {}
      if (!resp.ok) {
        const snippet = !data && text ? text.replace(/<[^>]+>/g, " ").trim().slice(0, 140) : "";
        return {
          data: null,
          status: resp.status,
          error: extractAuthError(data, resp.status, snippet || `Authentication request failed (HTTP ${resp.status}).`),
        };
      }
      return { data, status: resp.status, error: null };
    } catch (err) {
      return {
        data: null,
        status: 0,
        error: {
          code: "NETWORK_ERROR",
          message: `Network error contacting /api/auth/${String(endpoint || "").replace(/^\/+/, "")}: ${err?.message || "unavailable"}`,
        },
      };
    }
  }

  // Matches Neon SDK authClient surface while routing through our Worker /api/auth/* proxy
  const authClient = {
    signUp: {
      email: ({ name, email, password }) =>
        postAuthJson("sign-up/email", {
          name: String(name || "").trim(),
          email: String(email || "").trim().toLowerCase(),
          password,
        }),
    },
    signIn: {
      email: ({ email, password }) =>
        postAuthJson("sign-in/email", {
          email: String(email || "").trim().toLowerCase(),
          password,
        }),
    },
    emailOtp: {
      sendVerificationOtp: ({ email, type = "email-verification" }) =>
        postAuthJson("email-otp/send-verification-otp", {
          email: String(email || "").trim().toLowerCase(),
          type,
        }),
      verifyEmail: ({ email, otp }) =>
        postAuthJson("email-otp/verify-email", {
          email: String(email || "").trim().toLowerCase(),
          otp: String(otp || "").trim(),
        }),
    },
    sendVerificationEmail: ({ email, callbackURL }) =>
      postAuthJson("send-verification-email", {
        email: String(email || "").trim().toLowerCase(),
        callbackURL,
      }),
  };

  // Expose unified store API
  window.LavanyaStore = {
    formatINR,
    discountPercent,
    escapeHtml,
    getProducts,
    getProductById,
    getProductPrimaryImage,
    getProductImages,
    productMatchesCategory,
    sortProductsInStockFirst,
    loadCart,
    saveCart,
    addToCart,
    addGiftBoxBundleToCart,
    updateCartQty,
    removeCartItem,
    getCartMetrics,
    loadWishlist,
    toggleWishlist,
    removeFromWishlist,
    isInWishlist,
    isGiftWrapSelected,
    setGiftWrapSelected,
    getGiftMessage,
    setGiftMessage,
    getAppliedCoupon,
    setAppliedCoupon,
    getRecentOrders,
    saveOrderToHistory,
    findOrderById,
    fetchAuthSession,
    proceedToCheckout,
    performLogout,
    syncAuthHeaderUI,
    syncProductsFromApi,
    extractAuthError,
    authClient,
    renderCart,
    openCartDrawer,
    closeCartDrawer,
    openQuickView,
    showToast,
    createProductCardHTML,
  };

  function boot() {
    preserveAttributionParams();
    loadMetaPixelIfConfigured();
    injectSharedHeader();
    injectSharedFooter();
    ensureSharedModalsAndDrawer();
    setupLiveSearch();
    bindGlobalEvents();
    renderCart();
    syncWishlistUI();
    syncAuthHeaderUI();
    syncProductsFromApi();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
