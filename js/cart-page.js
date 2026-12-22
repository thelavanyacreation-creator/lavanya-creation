/**
 * Lavanya Creation — Full Shopping Bag Page Controller (js/cart-page.js)
 * Renders cart.html with live quantity controls, Luxury Gift Wrap (+GIFT_WRAP_FEE),
 * Optional Gift Message, Coupon Code (WELCOME10), and automatic 3-item Gift Box bundle detection.
 */

(function () {
  "use strict";

  const S = window.LavanyaStore;
  if (!S) return;
  const cfg = window.STORE_CONFIG || {};
  const $ = (sel) => document.querySelector(sel);

  function renderFullCart() {
    const emptyEl = $("#cartPageEmpty");
    const gridEl = $("#cartPageGrid");
    const itemsList = $("#cartPageItemsList");
    if (!gridEl || !itemsList) return;

    const cart = S.loadCart();
    const metrics = S.getCartMetrics();

    if (cart.length === 0) {
      if (emptyEl) emptyEl.style.display = "block";
      gridEl.style.display = "none";
      return;
    }

    if (emptyEl) emptyEl.style.display = "none";
    gridEl.style.display = "grid";

    const countEl = $("#cartPageCount");
    if (countEl) countEl.textContent = String(metrics.itemCount);

    // Show automatic 10% bundle promo banner when 3-item Gift Box or 3+ items qualify
    const bundleAlert = $("#cartBundleAlert");
    if (bundleAlert) {
      const hasBundle = metrics.bundleDiscountTotal > 0;
      bundleAlert.style.display = hasBundle ? "block" : "none";
      if (hasBundle) {
        bundleAlert.textContent = `🎁 3-Item Gift Box Bundle Discount Detected — You saved ${S.formatINR(metrics.bundleDiscountTotal)} (10% OFF Combo Savings)!`;
      }
    }

    itemsList.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-row-item" data-key="${S.escapeHtml(item.key)}">
        <a href="${item.isGiftBox ? "#gift-hamper" : `product.html?id=${encodeURIComponent(item.productId || item.key)}`}">
          <img src="${S.escapeHtml(item.image || "images/logo-sm.webp")}" alt="${S.escapeHtml(item.name)}" class="cart-row-thumb" width="82" height="98" />
        </a>
        <div class="cart-row-meta">
          <div class="cart-row-top">
            <div>
              <h3 class="cart-row-title">${S.escapeHtml(item.name)}</h3>
              <p class="cart-row-pack">${S.escapeHtml(item.packInfo || "")}</p>
            </div>
            <strong style="font-size:17px; color:var(--plum-deep); white-space:nowrap;">
              ${S.formatINR(item.price * item.qty)}
            </strong>
          </div>

          <div class="cart-row-bottom">
            <div class="qty-box">
              <button type="button" data-cart-action="dec" data-key="${S.escapeHtml(item.key)}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-action="inc" data-key="${S.escapeHtml(item.key)}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="remove-link" data-cart-action="remove" data-key="${S.escapeHtml(item.key)}">
              Remove Piece
            </button>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    // Sync Gift Wrap & Message
    const wrapCheckbox = $("#pageGiftWrapCheckbox");
    if (wrapCheckbox) wrapCheckbox.checked = S.isGiftWrapSelected();
    const wrapFeeLabel = $("#pageGiftWrapFeeLabel");
    if (wrapFeeLabel) wrapFeeLabel.textContent = `+${S.formatINR(cfg.GIFT_WRAP_FEE || 49)}`;

    const msgInput = $("#pageGiftMessageInput");
    if (msgInput && document.activeElement !== msgInput) {
      msgInput.value = S.getGiftMessage();
    }

    // Sync Coupon UI
    const appliedCoupon = S.getAppliedCoupon();
    const couponPill = $("#cartAppliedCouponPill");
    if (couponPill) {
      if (appliedCoupon) {
        couponPill.style.display = "flex";
        $("#cartCouponCodeDisplay").textContent = appliedCoupon.code;
        $("#cartCouponDescDisplay").textContent = appliedCoupon.label || `${appliedCoupon.value}% Off`;
      } else {
        couponPill.style.display = "none";
      }
    }

    // Update Summary Totals
    $("#cartPageSubtotal").textContent = S.formatINR(metrics.saleTotal);

    const mrpRow = $("#cartPageMrpSavingsRow");
    if (mrpRow) {
      mrpRow.style.display = metrics.mrpSavings > 0 ? "flex" : "none";
      $("#cartPageMrpSavingsVal").textContent = `−${S.formatINR(metrics.mrpSavings)}`;
    }

    const bundleRow = $("#cartPageBundleRow");
    if (bundleRow) {
      bundleRow.style.display = metrics.autoBundleDiscount > 0 ? "flex" : "none";
      $("#cartPageBundleVal").textContent = `−${S.formatINR(metrics.autoBundleDiscount)}`;
    }

    const couponRow = $("#cartPageCouponRow");
    if (couponRow) {
      couponRow.style.display = metrics.couponDiscount > 0 && appliedCoupon ? "flex" : "none";
      if (appliedCoupon) $("#cartPageCouponTag").textContent = appliedCoupon.code;
      $("#cartPageCouponVal").textContent = `−${S.formatINR(metrics.couponDiscount)}`;
    }

    const wrapRow = $("#cartPageGiftWrapRow");
    if (wrapRow) {
      wrapRow.style.display = metrics.wrapSelected ? "flex" : "none";
      $("#cartPageGiftWrapVal").textContent = `+${S.formatINR(metrics.giftWrapFee)}`;
    }

    $("#cartPageGrandTotal").textContent = S.formatINR(metrics.grandTotal);
  }

  function bindCartPageEvents() {
    $("#cartPageItemsList")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cart-action]");
      if (!btn) return;
      const action = btn.dataset.cartAction;
      const key = btn.dataset.key;

      if (action === "inc") S.updateCartQty(key, 1);
      else if (action === "dec") S.updateCartQty(key, -1);
      else if (action === "remove") S.removeCartItem(key);

      renderFullCart();
    });

    $("#pageGiftWrapCheckbox")?.addEventListener("change", (e) => {
      S.setGiftWrapSelected(e.target.checked);
      renderFullCart();
    });

    $("#pageGiftMessageInput")?.addEventListener("input", (e) => {
      S.setGiftMessage(e.target.value);
    });

    function applyCartCoupon() {
      const input = $("#cartCouponInput");
      const raw = (input?.value || "").trim().toUpperCase();
      if (!raw) {
        S.showToast("Enter a coupon code (e.g. WELCOME10)");
        return;
      }
      const coupons = cfg.COUPONS || {};
      const match = coupons[raw];
      if (match) {
        S.setAppliedCoupon({ code: raw, value: match.value || 10, label: match.label || "10% Off" });
        if (input) input.value = "";
        S.showToast(`🎉 Coupon "${raw}" applied!`);
        renderFullCart();
      } else {
        S.showToast(`Invalid code "${raw}". Try WELCOME10`);
      }
    }

    $("#cartApplyCouponBtn")?.addEventListener("click", applyCartCoupon);
    $("#cartCouponInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyCartCoupon();
      }
    });
    $("#cartRemoveCouponBtn")?.addEventListener("click", () => {
      S.setAppliedCoupon(null);
      S.showToast("Coupon removed.");
      renderFullCart();
    });

    $("#cartProceedBtn")?.addEventListener("click", async (e) => {
      e.preventDefault();
      if (S.loadCart().length === 0) {
        S.showToast("Your bag is empty.");
        return;
      }
      await S.proceedToCheckout("/checkout");
    });

    window.addEventListener("lavanya:cart-changed", renderFullCart);
  }

  function initCartPage() {
    renderFullCart();
    bindCartPageEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCartPage);
  } else {
    initCartPage();
  }
})();
