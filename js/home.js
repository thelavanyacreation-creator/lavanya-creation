/**
 * Lavanya Creation — Homepage Controller (js/home.js)
 * Renders Trending/Must-Have grid, Shop by Category cards, Under-₹99 Add-Ons strip,
 * Interactive 3-Piece Gift Box Builder, and Newsletter Signup.
 */

(function () {
  "use strict";

  const S = window.LavanyaStore;
  if (!S) return;
  const $ = (sel) => document.querySelector(sel);

  const hamperState = {
    picks: [],
    note: "",
  };

  function renderTrendingGrid() {
    const grid = $("#trendingGrid");
    if (!grid) return;

    // Exclude tiny add-ons from main Trending showcase, always pin inStock=true first
    const mainCatalog = S.sortProductsInStockFirst(
      S.getProducts().filter((p) => !p.isAddOn),
      "featured"
    );

    const visibleCountEl = $("#trendingCountText");
    if (visibleCountEl) {
      visibleCountEl.textContent = `${mainCatalog.length} curated pieces ready to ship`;
    }

    grid.innerHTML = mainCatalog.map((p) => S.createProductCardHTML(p)).join("");
  }

  function renderCategoryShowcase() {
    const mount = $("#categoryShowcaseGrid");
    if (!mount) return;

    const showcase = [
      {
        id: "necklaces",
        title: "Necklaces & Pendants",
        thumb: "images/love-pendant-studio.webp",
      },
      {
        id: "anti-tarnish",
        title: "Anti-Tarnish Daily Wear",
        thumb: "images/panda-combo-studio.webp",
      },
      {
        id: "earrings",
        title: "Earrings & Combos",
        thumb: "images/bow-combo-studio.webp",
      },
      {
        id: "korean-bows",
        title: "Korean Hair Bows",
        thumb: "images/korean-bow-pearl-blush.webp",
      },
      {
        id: "hair-clips",
        title: "Floral Tulip Clips",
        thumb: "images/hair-clip-blush-pink.webp",
      },
      {
        id: "gift-hampers",
        title: "Gift Hampers & Mystery",
        thumb: "images/mystery-box-studio.webp",
      },
    ];

    const allProducts = S.getProducts();
    mount.innerHTML = showcase
      .map((cat) => {
        const count = allProducts.filter((p) => S.productMatchesCategory(p, cat.id)).length;
        return `
        <a href="collections.html?category=${encodeURIComponent(cat.id)}" class="category-visual-card">
          <div class="category-visual-thumb">
            <img src="${S.escapeHtml(cat.thumb)}" alt="${S.escapeHtml(cat.title)}" loading="lazy" width="320" height="320" />
          </div>
          <h3 class="category-visual-title">${S.escapeHtml(cat.title)}</h3>
          <span class="category-visual-meta">${count} ${count === 1 ? "design" : "designs"} →</span>
        </a>
      `;
      })
      .join("");
  }

  function renderAddOnsStrip() {
    const track = $("#addonsStripTrack");
    if (!track) return;

    const addons = S.sortProductsInStockFirst(
      S.getProducts().filter((p) => p.isAddOn === true),
      "price-asc"
    );

    track.innerHTML = addons
      .map((p) => {
        const img = S.getProductPrimaryImage(p);
        return `
        <article class="addon-card" data-id="${S.escapeHtml(p.id)}">
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="addon-media">
            <img src="${S.escapeHtml(img.src)}" alt="${S.escapeHtml(img.alt)}" loading="lazy" width="400" height="300" />
            <span class="addon-price-pill">${S.formatINR(p.price)}</span>
          </a>
          <div class="addon-body">
            <h3 class="addon-title">
              <a href="product.html?id=${encodeURIComponent(p.id)}">${S.escapeHtml(p.name)}</a>
            </h3>
            <p class="addon-desc">${S.escapeHtml(p.packInfo || p.styleTag)}</p>
            <button
              type="button"
              class="btn-card-add"
              data-action="add-to-cart"
              data-id="${S.escapeHtml(p.id)}"
              style="margin-top:auto;"
            >
              + Add (${S.formatINR(p.price)})
            </button>
          </div>
        </article>
      `;
      })
      .join("");
  }

  function renderHamperBuilder() {
    const pickerGrid = $("#hamperPickerGrid");
    const slotsContainer = $("#hamperSlots");
    const addBtn = $("#addHamperBtn");
    if (!pickerGrid || !slotsContainer || !addBtn) return;

    const eligible = S.getProducts().filter(
      (p) => p.inStock && !p.isAddOn && !p.isMysteryBox && p.giftBoxEligible !== false
    );
    const maxSlots = (window.STORE_CONFIG && window.STORE_CONFIG.giftBoxSize) || 3;
    const discountPct = (window.STORE_CONFIG && window.STORE_CONFIG.giftBoxDiscountPercent) || 10;

    pickerGrid.innerHTML = eligible
      .map((p) => {
        const img = S.getProductPrimaryImage(p);
        const count = hamperState.picks.filter((id) => id === p.id).length;
        const isFull = hamperState.picks.length >= maxSlots;
        return `
        <div class="hamper-item ${count > 0 ? "selected" : ""}">
          <div class="hamper-item-thumb">
            <img src="${S.escapeHtml(img.src)}" alt="${S.escapeHtml(img.alt)}" loading="lazy" width="320" height="320" />
            ${count > 0 ? `<span class="picked-badge">${count}× Selected</span>` : ""}
          </div>
          <div class="hamper-item-body">
            <h4 class="hamper-item-title">${S.escapeHtml(p.name)}</h4>
            <p class="hamper-item-price">${S.formatINR(p.price)} • ${S.escapeHtml(p.styleTag)}</p>
            <button
              type="button"
              class="btn-hamper-pick"
              data-home-action="hamper-add"
              data-id="${S.escapeHtml(p.id)}"
              ${isFull ? "disabled" : ""}
            >
              ${isFull ? "Box Full (3/3)" : "+ Add to Box"}
            </button>
          </div>
        </div>
      `;
      })
      .join("");

    const pickedObjects = hamperState.picks.map((id) => S.getProductById(id)).filter(Boolean);
    const rawTotal = pickedObjects.reduce((s, p) => s + p.price, 0);
    const isFull = pickedObjects.length === maxSlots;
    const discount = isFull ? Math.round((rawTotal * discountPct) / 100) : 0;
    const finalTotal = rawTotal - discount;

    slotsContainer.innerHTML = Array.from({ length: maxSlots }, (_, idx) => {
      const p = pickedObjects[idx];
      if (!p) {
        return `<div class="hamper-slot empty">Slot ${idx + 1} — Pick any piece from the left</div>`;
      }
      const img = S.getProductPrimaryImage(p);
      return `
        <div class="hamper-slot">
          <img src="${S.escapeHtml(img.src)}" alt="${S.escapeHtml(p.name)}" width="44" height="44" />
          <div class="hamper-slot-meta">
            <strong>${S.escapeHtml(p.name)}</strong>
            <span>${S.formatINR(p.price)}</span>
          </div>
          <button type="button" class="slot-remove" data-home-action="hamper-remove" data-slot="${idx}" aria-label="Remove item">×</button>
        </div>
      `;
    }).join("");

    $("#hamperRawTotal").textContent = S.formatINR(rawTotal);
    $("#hamperDiscountVal").textContent = isFull
      ? `−${S.formatINR(discount)} (${discountPct}% OFF)`
      : `Pick ${maxSlots - pickedObjects.length} more`;
    $("#hamperFinalTotal").textContent = S.formatINR(finalTotal);

    addBtn.disabled = !isFull;
    addBtn.textContent = isFull
      ? `Add Gift Box to Bag • ${S.formatINR(finalTotal)}`
      : `Pick ${maxSlots - pickedObjects.length} More to Unlock 10% OFF`;
  }

  function setupHomeInteractions() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-home-action]");
      if (!el) return;
      const action = el.dataset.homeAction;
      if (action === "hamper-add") {
        const id = el.dataset.id;
        if (hamperState.picks.length < 3) {
          hamperState.picks.push(id);
          renderHamperBuilder();
          S.showToast(
            hamperState.picks.length === 3
              ? "🎉 10% Combo Discount unlocked! Add your Gift Box to bag."
              : `Picked ${hamperState.picks.length}/3 pieces for your Gift Box`
          );
        }
      } else if (action === "hamper-remove") {
        const slotIdx = Number(el.dataset.slot);
        if (!Number.isNaN(slotIdx)) {
          hamperState.picks.splice(slotIdx, 1);
          renderHamperBuilder();
        }
      }
    });

    $("#addHamperBtn")?.addEventListener("click", () => {
      if (hamperState.picks.length < 3) return;
      if (S.addGiftBoxBundleToCart(hamperState.picks)) {
        hamperState.picks = [];
        renderHamperBuilder();
      }
    });

    $("#clearHamperBtn")?.addEventListener("click", () => {
      hamperState.picks = [];
      renderHamperBuilder();
    });

    $("#newsletterForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const emailInput = $("#newsletterEmail");
      const msgEl = $("#newsletterFeedback");
      const email = (emailInput?.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        S.showToast("Please enter a valid email address.");
        return;
      }
      try {
        localStorage.setItem("lavanya_newsletter_email", email);
      } catch {}
      if (emailInput) emailInput.value = "";
      if (msgEl) {
        msgEl.style.display = "block";
        msgEl.textContent = "🎉 Welcome to Lavanya Creation! Use code WELCOME10 at checkout for 10% off your first order.";
      }
      S.showToast("Subscribed! Code WELCOME10 unlocked.");
    });
  }

  function initHome() {
    renderTrendingGrid();
    renderCategoryShowcase();
    renderAddOnsStrip();
    renderHamperBuilder();
    setupHomeInteractions();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHome);
  } else {
    initHome();
  }
})();
