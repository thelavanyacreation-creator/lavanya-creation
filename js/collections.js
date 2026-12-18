/**
 * Lavanya Creation — Collections Catalog Controller (js/collections.js)
 * Supports URL query params (?category=, ?search=, ?budget=), multi-style category pills,
 * In-Stock-First sorting, In-Stock Only toggle, Budget filters, and Price sorting.
 */

(function () {
  "use strict";

  const S = window.LavanyaStore;
  if (!S) return;
  const $ = (sel) => document.querySelector(sel);

  const filterState = {
    category: "all",
    budget: "all",
    search: "",
    inStockOnly: false,
    sort: "featured",
  };

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.has("category")) filterState.category = params.get("category") || "all";
    if (params.has("budget")) filterState.budget = params.get("budget") || "all";
    if (params.has("search")) filterState.search = (params.get("search") || "").trim();
  }

  function syncUrlParams() {
    const params = new URLSearchParams();
    if (filterState.category && filterState.category !== "all") params.set("category", filterState.category);
    if (filterState.budget && filterState.budget !== "all") params.set("budget", filterState.budget);
    if (filterState.search) params.set("search", filterState.search);
    const qs = params.toString();
    const newUrl = qs ? `collections.html?${qs}` : "collections.html";
    window.history.replaceState(null, "", newUrl);
  }

  function renderCategoryPills() {
    const container = $("#collectionsCategoryPills");
    if (!container) return;

    const categories = window.CATALOG_CATEGORIES || [];
    const allProducts = S.getProducts();

    container.innerHTML = categories
      .map((cat) => {
        const count =
          cat.id === "all"
            ? allProducts.length
            : allProducts.filter((p) => S.productMatchesCategory(p, cat.id)).length;

        const isActive = filterState.category === cat.id;
        return `
        <button
          type="button"
          class="cat-tab ${isActive ? "active" : ""}"
          data-cat="${S.escapeHtml(cat.id)}"
          role="tab"
          aria-selected="${isActive ? "true" : "false"}"
        >
          ${S.escapeHtml(cat.label)}
          <span class="cat-count">${count}</span>
        </button>
      `;
      })
      .join("");
  }

  function renderBudgetPills() {
    const container = $("#collectionsBudgetPills");
    if (!container) return;

    const budgets = window.BUDGET_FILTERS || [];
    container.innerHTML = budgets
      .map(
        (b) => `
      <button
        type="button"
        class="budget-pill ${filterState.budget === b.id ? "active" : ""}"
        data-budget="${S.escapeHtml(b.id)}"
      >
        ${S.escapeHtml(b.label)}
      </button>
    `
      )
      .join("");
  }

  function getFilteredItems() {
    const budgetDef = (window.BUDGET_FILTERS || []).find((b) => b.id === filterState.budget);
    const q = filterState.search.toLowerCase();

    const filtered = S.getProducts().filter((p) => {
      if (!S.productMatchesCategory(p, filterState.category)) return false;
      if (filterState.inStockOnly && !p.inStock) return false;
      if (budgetDef && budgetDef.id !== "all" && budgetDef.match && !budgetDef.match(p)) return false;
      if (q) {
        const hay = `${p.name} ${p.styleTag} ${p.description} ${p.packInfo || ""} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return S.sortProductsInStockFirst(filtered, filterState.sort);
  }

  function renderCatalogGrid() {
    const grid = $("#collectionsProductGrid");
    const countLabel = $("#collectionsCountLabel");
    const activeQueryBanner = $("#activeSearchBanner");
    if (!grid) return;

    const items = getFilteredItems();

    if (countLabel) {
      countLabel.textContent = `Showing ${items.length} ${items.length === 1 ? "piece" : "pieces"}`;
    }

    if (activeQueryBanner) {
      if (filterState.search) {
        activeQueryBanner.style.display = "flex";
        $("#activeSearchTerm").textContent = filterState.search;
      } else {
        activeQueryBanner.style.display = "none";
      }
    }

    if (items.length === 0) {
      const catObj = (window.CATALOG_CATEGORIES || []).find((c) => c.id === filterState.category);
      const isComingSoonCategory =
        !filterState.search && (filterState.category === "traditional-kundan" || filterState.category === "oxidized");

      if (isComingSoonCategory) {
        grid.innerHTML = `
          <div class="empty-state">
            <span class="section-kicker" style="margin-bottom:8px;">Upcoming Drop Alert</span>
            <h3>${S.escapeHtml(catObj ? catObj.label : "New Artisanal")} Collection Dropping Soon</h3>
            <p style="max-width:520px; margin:0 auto 20px;">
              Our Kolkata master karigars are putting finishing touches on this festive batch. Follow <strong>@official_lavanya_creation</strong> on Instagram for first access or browse all our in-stock designs ready to ship today!
            </p>
            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:12px;">
              <a href="${S.escapeHtml((window.STORE_CONFIG && window.STORE_CONFIG.INSTAGRAM_URL) || "https://instagram.com/official_lavanya_creation")}" target="_blank" rel="noopener noreferrer" class="btn btn-rosegold">
                Follow @official_lavanya_creation →
              </a>
              <button type="button" class="btn btn-plum" id="resetCollectionsBtn">
                Browse All In-Stock Designs
              </button>
            </div>
          </div>
        `;
      } else {
        grid.innerHTML = `
          <div class="empty-state">
            <h3>No Matching Jewellery Found</h3>
            <p>Try clearing your filters or searching another style such as Love Pendant, Panda, Korean Bow, or Tulip.</p>
            <button type="button" class="btn btn-plum" id="resetCollectionsBtn">Show All In-Stock Collections</button>
          </div>
        `;
      }

      $("#resetCollectionsBtn")?.addEventListener("click", resetAllFilters);
      return;
    }

    grid.innerHTML = items.map((p) => S.createProductCardHTML(p)).join("");
  }

  function resetAllFilters() {
    filterState.category = "all";
    filterState.budget = "all";
    filterState.search = "";
    filterState.inStockOnly = false;
    filterState.sort = "featured";
    const stockCheckbox = $("#inStockOnlyToggle");
    if (stockCheckbox) stockCheckbox.checked = false;
    const sortSel = $("#collectionsSortSelect");
    if (sortSel) sortSel.value = "featured";
    const pageSearch = $("#collectionsSearchInput");
    if (pageSearch) pageSearch.value = "";
    syncUrlParams();
    renderCategoryPills();
    renderBudgetPills();
    renderCatalogGrid();
  }

  function bindEvents() {
    $("#collectionsCategoryPills")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-tab");
      if (!btn) return;
      filterState.category = btn.dataset.cat;
      syncUrlParams();
      renderCategoryPills();
      renderCatalogGrid();
    });

    $("#collectionsBudgetPills")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".budget-pill");
      if (!btn) return;
      filterState.budget = btn.dataset.budget;
      syncUrlParams();
      renderBudgetPills();
      renderCatalogGrid();
    });

    $("#inStockOnlyToggle")?.addEventListener("change", (e) => {
      filterState.inStockOnly = e.target.checked;
      renderCatalogGrid();
    });

    $("#collectionsSortSelect")?.addEventListener("change", (e) => {
      filterState.sort = e.target.value;
      renderCatalogGrid();
    });

    const pageSearch = $("#collectionsSearchInput");
    if (pageSearch) {
      pageSearch.value = filterState.search;
      pageSearch.addEventListener("input", () => {
        filterState.search = pageSearch.value.trim();
        syncUrlParams();
        renderCatalogGrid();
      });
    }

    $("#clearSearchFilterBtn")?.addEventListener("click", () => {
      filterState.search = "";
      if (pageSearch) pageSearch.value = "";
      syncUrlParams();
      renderCatalogGrid();
    });
  }

  function initCollections() {
    readQueryParams();
    renderCategoryPills();
    renderBudgetPills();
    bindEvents();
    renderCatalogGrid();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCollections);
  } else {
    initCollections();
  }
})();
