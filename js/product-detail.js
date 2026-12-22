/**
 * Lavanya Creation — Dynamic Product Detail Page Controller (js/product-detail.js)
 * Reads ?id=... from URL, renders multi-image zoom gallery, MRP/Sale/% OFF pricing,
 * Quantity selector, Add to Cart, Add to Wishlist, Care Instructions & Related Products.
 */

(function () {
  "use strict";

  const S = window.LavanyaStore;
  if (!S) return;
  const $ = (sel) => document.querySelector(sel);

  let selectedQty = 1;

  function injectProductStructuredData(p) {
    const existing = $("#pdpSchema");
    if (existing) existing.remove();
    const cfg = window.STORE_CONFIG || {};
    const domain = cfg.DOMAIN || "https://lavanyacreations.in";
    const imgs = S.getProductImages(p).map((i) => `${domain}/${i.src}`);

    const schema = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      sku: p.sku || p.id,
      description: p.description,
      image: imgs,
      brand: { "@type": "Brand", name: cfg.STORE_NAME || "Lavanya Creation" },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: String(p.rating || 4.9),
        reviewCount: String(p.reviews || 32),
      },
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: String(p.price),
        availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "INR" },
          shippingDestination: { "@type": "DefinedRegion", "addressCountry": "IN" },
        },
      },
    };

    const s = document.createElement("script");
    s.id = "pdpSchema";
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(schema);
    document.head.appendChild(s);
  }

  function renderProductDetail() {
    const mount = $("#pdpContainer");
    const relatedMount = $("#relatedProductsGrid");
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    let p = id ? S.getProductById(id) : null;

    // Fallback to featured first item if ID missing or invalid
    if (!p) {
      p = S.getProducts()[0];
    }

    if (!p) {
      mount.innerHTML = `<div class="empty-state"><h3>Product Not Found</h3><a href="collections.html" class="btn btn-plum">Browse Catalog</a></div>`;
      return;
    }

    document.title = `${p.name} — Lavanya Creation`;
    injectProductStructuredData(p);

    const imgs = S.getProductImages(p);
    const firstImg = imgs[0] || S.getProductPrimaryImage(p);
    const pct = S.discountPercent(p.price, p.mrp);
    const savings = Math.max(0, (p.mrp || p.price) - p.price);
    const wishlisted = S.isInWishlist(p.id);

    const breadcrumbCurrent = $("#pdpBreadcrumbName");
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = p.name;

    mount.innerHTML = `
      <div class="pdp-grid">
        <!-- Left: Gallery with Interactive Zoom -->
        <div class="pdp-gallery">
          <div class="pdp-main-stage" id="pdpZoomStage" title="Click or move mouse to zoom">
            <img id="pdpMainImg" src="${S.escapeHtml(firstImg.src)}" alt="${S.escapeHtml(firstImg.alt)}" width="800" height="1000" />
            <span class="qv-zoom-tip">Click or hover to zoom 🔍</span>
          </div>

          ${
            imgs.length > 1
              ? `<div class="pdp-thumbs-row">
                  ${imgs
                    .map(
                      (img, i) => `
                    <button type="button" class="pdp-thumb-btn ${i === 0 ? "active" : ""}" data-pdp-idx="${i}" aria-label="Show gallery photo ${i + 1}">
                      <img src="${S.escapeHtml(img.src)}" alt="${S.escapeHtml(img.alt)}" width="72" height="86" />
                    </button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>

        <!-- Right: Info, Pricing, Actions & Care -->
        <div class="pdp-info-col">
          <div class="pdp-badges-row">
            <span class="${p.isMysteryBox ? "badge-mystery" : "badge-style"}">${S.escapeHtml(p.styleTag)}</span>
            ${p.isAddOn ? `<span class="badge-addon">Under ₹99 Gift Add-On</span>` : ""}
            ${pct > 0 ? `<span class="badge-off">${pct}% OFF</span>` : ""}
            <span class="${p.inStock ? "free-ship-micro" : "badge-soldout"}">
              ${p.inStock ? "✓ In Stock • Ready to Dispatch" : "Sold Out"}
            </span>
          </div>

          <h1 class="pdp-title">${S.escapeHtml(p.name)}</h1>

          <div style="font-size:13.5px; color:var(--ink-secondary); display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <span class="stars">★★★★★ ${(p.rating || 4.9).toFixed(1)}</span>
            <span>(${p.reviews || 32} verified shoppers)</span>
            <span>•</span>
            <span>SKU: ${S.escapeHtml(p.sku || p.id)}</span>
          </div>

          <p style="font-size:13.5px; color:var(--plum-royal); font-weight:600; margin:0;">
            ${S.escapeHtml(p.packInfo || "")}
          </p>

          <div class="pdp-price-box">
            <span class="price-sale">${S.formatINR(p.price)}</span>
            ${p.mrp > p.price ? `<span class="price-mrp" style="font-size:17px;">${S.formatINR(p.mrp)}</span>` : ""}
            ${savings > 0 ? `<span class="qv-save-tag" style="font-size:13px;">You Save ${S.formatINR(savings)}</span>` : ""}
          </div>

          <div class="qv-free-badge" style="margin:0;">
            🚚 FREE Pan-India Shipping • Dispatched within 24–48 hrs from Kolkata • UPI, Razorpay &amp; COD
          </div>

          <p style="font-size:15px; line-height:1.7; color:var(--ink-secondary); margin:4px 0 0;">
            ${S.escapeHtml(p.description)}
          </p>

          <div class="pdp-qty-actions">
            <div class="qty-selector" aria-label="Quantity selector">
              <button type="button" id="pdpQtyDec" aria-label="Decrease quantity">−</button>
              <span id="pdpQtyVal">1</span>
              <button type="button" id="pdpQtyInc" aria-label="Increase quantity">+</button>
            </div>

            <button
              type="button"
              class="btn btn-plum"
              id="pdpAddToCartBtn"
              style="flex:1; min-width:170px; justify-content:center;"
              ${!p.inStock ? "disabled" : ""}
            >
              ${p.inStock ? `Add to Cart • ${S.formatINR(p.price)}` : "Currently Sold Out"}
            </button>

            <button
              type="button"
              class="btn btn-rosegold"
              id="pdpBuyNowBtn"
              style="min-width:150px; justify-content:center;"
              ${!p.inStock ? "disabled" : ""}
            >
              ${p.inStock ? "⚡ Buy Now" : "Sold Out"}
            </button>

            <button
              type="button"
              class="btn btn-outline-plum ${wishlisted ? "active" : ""}"
              id="pdpWishlistBtn"
              data-action="toggle-wishlist"
              data-wishlist-id="${S.escapeHtml(p.id)}"
              data-id="${S.escapeHtml(p.id)}"
            >
              ${wishlisted ? "♥ Saved in Wishlist" : "♡ Add to Wishlist"}
            </button>
          </div>

          <div class="pdp-detail-boxes">
            <div class="pdp-detail-card">
              <h3>✨ Jewellery &amp; Couture Care Tips</h3>
              <p>${S.escapeHtml(p.careTips)}</p>
            </div>

            <div class="pdp-detail-card">
              <h3>🎁 Gift Packaging &amp; Urban Store Guarantee</h3>
              <p>
                Packed inside luxury gift-ready presentation wrap at our Kolkata studio. Need a plush velvet keepsake box? Add Signature Gift Wrap (+₹${(window.STORE_CONFIG && window.STORE_CONFIG.GIFT_WRAP_FEE) || 49}) right inside your shopping bag.
              </p>
            </div>
          </div>
        </div>
      </div>
    `;

    // Gallery & Zoom listeners
    const stage = $("#pdpZoomStage");
    const mainImg = $("#pdpMainImg");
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

    document.querySelectorAll(".pdp-thumb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.pdpIdx);
        const item = imgs[idx];
        if (item && mainImg) {
          mainImg.src = item.src;
          mainImg.alt = item.alt;
          document.querySelectorAll(".pdp-thumb-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
        }
      });
    });

    // Qty & Add to Cart
    function updateQtyUI() {
      $("#pdpQtyVal").textContent = String(selectedQty);
      if (p.inStock) {
        $("#pdpAddToCartBtn").textContent = `Add to Cart • ${S.formatINR(p.price * selectedQty)}`;
      }
    }

    $("#pdpQtyDec")?.addEventListener("click", () => {
      if (selectedQty > 1) {
        selectedQty -= 1;
        updateQtyUI();
      }
    });

    $("#pdpQtyInc")?.addEventListener("click", () => {
      if (selectedQty < 10) {
        selectedQty += 1;
        updateQtyUI();
      }
    });

    $("#pdpAddToCartBtn")?.addEventListener("click", () => {
      S.addToCart(p.id, selectedQty, true);
    });

    $("#pdpBuyNowBtn")?.addEventListener("click", async () => {
      if (S.addToCart(p.id, selectedQty, false)) {
        await S.proceedToCheckout("/checkout");
      }
    });

    // Related Products
    if (relatedMount) {
      const related = S.sortProductsInStockFirst(
        S.getProducts().filter((item) => item.id !== p.id && !item.isAddOn),
        "featured"
      ).slice(0, 4);

      relatedMount.innerHTML = related.map((item) => S.createProductCardHTML(item)).join("");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderProductDetail);
  } else {
    renderProductDetail();
  }
})();
