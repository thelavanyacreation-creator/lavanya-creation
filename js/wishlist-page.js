/**
 * Lavanya Creation — Wishlist Page Controller (js/wishlist-page.js)
 * Displays all saved wishlist items with Remove and 1-click "Move to Cart" buttons.
 */

(function () {
  "use strict";

  const S = window.LavanyaStore;
  if (!S) return;
  const $ = (sel) => document.querySelector(sel);

  function renderWishlistGrid() {
    const grid = $("#wishlistGrid");
    const emptyEl = $("#wishlistEmptyState");
    const countText = $("#wishlistTotalLabel");
    if (!grid) return;

    const savedIds = S.loadWishlist();
    const items = savedIds.map((id) => S.getProductById(id)).filter(Boolean);

    if (countText) {
      countText.textContent = `${items.length} saved ${items.length === 1 ? "piece" : "pieces"}`;
    }

    if (items.length === 0) {
      grid.innerHTML = "";
      grid.style.display = "none";
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }

    grid.style.display = "grid";
    if (emptyEl) emptyEl.style.display = "none";

    grid.innerHTML = items
      .map((p) => {
        const img = S.getProductPrimaryImage(p);
        const pct = S.discountPercent(p.price, p.mrp);
        return `
        <article class="product-card" data-id="${S.escapeHtml(p.id)}">
          <div class="product-media">
            <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;width:100%;height:100%;">
              <img src="${S.escapeHtml(img.src)}" alt="${S.escapeHtml(img.alt)}" width="800" height="1000" loading="lazy" />
            </a>
            <div class="product-badges">
              <span class="${p.isMysteryBox ? "badge-mystery" : "badge-style"}">${S.escapeHtml(p.styleTag)}</span>
              ${pct > 0 ? `<span class="badge-off">${pct}% OFF</span>` : ""}
            </div>
          </div>

          <div class="product-body">
            <div class="rating-row">
              <span class="stars">★ ${(p.rating || 4.9).toFixed(1)}</span>
              <span class="free-ship-micro">✓ Free Delivery</span>
            </div>

            <h3 class="product-title">
              <a href="product.html?id=${encodeURIComponent(p.id)}" class="product-title-link">${S.escapeHtml(p.name)}</a>
            </h3>
            <p class="product-pack">${S.escapeHtml(p.packInfo || p.styleTag)}</p>

            <div class="price-row">
              <span class="price-sale">${S.formatINR(p.price)}</span>
              ${p.mrp > p.price ? `<span class="price-mrp">${S.formatINR(p.mrp)}</span>` : ""}
            </div>

            <div class="card-actions" style="grid-template-columns:1fr; gap:8px;">
              <button
                type="button"
                class="btn-card-add"
                data-wl-action="move-to-cart"
                data-id="${S.escapeHtml(p.id)}"
                ${!p.inStock ? "disabled" : ""}
              >
                ${p.inStock ? "🛍️ Move to Cart" : "Sold Out"}
              </button>
              <button
                type="button"
                class="btn-card-qv"
                data-wl-action="remove"
                data-id="${S.escapeHtml(p.id)}"
              >
                Remove from Wishlist
              </button>
            </div>
          </div>
        </article>
      `;
      })
      .join("");
  }

  function setupWishlistListeners() {
    $("#wishlistGrid")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wl-action]");
      if (!btn) return;
      const action = btn.dataset.wlAction;
      const id = btn.dataset.id;

      if (action === "move-to-cart") {
        if (S.addToCart(id, 1, true)) {
          S.removeFromWishlist(id);
          renderWishlistGrid();
          S.showToast("Moved piece from Wishlist to your Shopping Bag!");
        }
      } else if (action === "remove") {
        S.removeFromWishlist(id);
        renderWishlistGrid();
        S.showToast("Removed from Wishlist.");
      }
    });

    window.addEventListener("lavanya:wishlist-changed", renderWishlistGrid);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      renderWishlistGrid();
      setupWishlistListeners();
    });
  } else {
    renderWishlistGrid();
    setupWishlistListeners();
  }
})();
