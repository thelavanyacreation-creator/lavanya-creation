/**
 * Lavanya Creation — Checkout Controller (checkout.js)
 * Connects with js/config.js + js/store.js:
 * - Syncs cart, Gift Wrap (+GIFT_WRAP_FEE), Gift Note, Coupon & automatic 10% 3-Item Bundle discount
 * - Option A: Pay via UPI QR (upi://pay?pa=UPI_ID&pn=Urban%20Store&am=TOTAL&cu=INR) + Copy + App link + UTR + Razorpay Payment Link
 * - Option B: Cash on Delivery (COD)
 * - Saves completed order into recentOrders array & lastOrder in localStorage, clears cart, redirects to order-confirmed.html
 */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const cfg = window.STORE_CONFIG || {};
  const S = window.LavanyaStore;

  const checkoutState = {
    paymentMethod: "razorpay", // 'razorpay' | 'upi' | 'cod'
  };

  function getCart() {
    return S ? S.loadCart() : [];
  }

  function showToast(msg) {
    if (S && S.showToast) S.showToast(msg);
  }

  function formatINR(num) {
    return `₹${Math.round(Number(num) || 0).toLocaleString("en-IN")}`;
  }

  function updatePayButtonLabel(grandTotal) {
    const btn = $("#placeOrderBtn");
    if (!btn) return;
    if (btn.disabled) return;
    const amt = formatINR(grandTotal);
    if (checkoutState.paymentMethod === "razorpay") {
      btn.textContent = `Pay Online • ${amt}`;
    } else if (checkoutState.paymentMethod === "cod") {
      btn.textContent = `Place Cash on Delivery Order • ${amt}`;
    } else {
      btn.textContent = `Place UPI Order • ${amt}`;
    }
  }

  function showApiError(msg) {
    const box = $("#checkoutApiError");
    if (!box) return;
    if (!msg) {
      box.style.display = "none";
      box.textContent = "";
      return;
    }
    box.style.display = "block";
    box.textContent = msg;
  }

  function updateDynamicUpiQr(amount) {
    const qrImg = $("#upiDynamicQrImg");
    const openAppBtn = $("#openUpiAppBtn");
    const upiIdText = $("#upiIdText");
    const rzpLinkBtn = $("#payViaRazorpayLinkBtn");

    const upiVpa = (cfg.UPI_ID || "8910297699@slc").trim();
    const payeeName = cfg.LEGAL_ENTITY || "Urban Store";
    // Exact format requested: upi://pay?pa=UPI_ID&pn=Urban%20Store&am=TOTAL&cu=INR
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(payeeName)}&am=${Math.round(amount)}&cu=INR`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(upiUri)}`;

    if (qrImg) qrImg.src = qrUrl;
    if (openAppBtn) openAppBtn.href = upiUri;
    if (upiIdText) upiIdText.textContent = upiVpa;

    // Show Razorpay Payment Link button if populated in js/config.js
    const rzpLink = (cfg.RAZORPAY_PAYMENT_LINK || "").trim();
    if (rzpLinkBtn) {
      if (rzpLink) {
        rzpLinkBtn.style.display = "inline-flex";
        rzpLinkBtn.href = rzpLink;
      } else {
        rzpLinkBtn.style.display = "none";
      }
    }
  }

  function renderOrderSummary() {
    const cart = getCart();
    const itemsList = $("#summaryItemsList");
    if (!itemsList || !S) return;

    itemsList.innerHTML = cart
      .map(
        (item) => `
      <div class="summary-item">
        <div class="summary-item-img-wrap">
          <img src="${S.escapeHtml(item.image || "images/logo-sm.webp")}" alt="${S.escapeHtml(item.name)}" width="64" height="64" />
          <span class="summary-item-qty">${item.qty}</span>
        </div>
        <div class="summary-item-details">
          <div class="summary-item-name">${S.escapeHtml(item.name)}</div>
          <div class="summary-item-pack">${S.escapeHtml(item.packInfo || "Handcrafted Piece")}</div>
          <div class="summary-item-unit-price">${formatINR(item.price)} each</div>
        </div>
        <div class="summary-item-total">${formatINR(item.price * item.qty)}</div>
      </div>
    `
      )
      .join("");

    const m = S.getCartMetrics();
    const giftNote = S.getGiftMessage();
    const giftNoteBox = $("#checkoutGiftNoteBox");
    if (giftNoteBox) {
      giftNoteBox.style.display = giftNote ? "block" : "none";
      if (giftNote) $("#checkoutGiftNoteText").textContent = `"${giftNote}"`;
    }

    $("#summaryItemCount").textContent = `${m.itemCount} ${m.itemCount === 1 ? "item" : "items"}`;
    $("#summarySubtotalVal").textContent = formatINR(m.saleTotal);

    const mrpRow = $("#summaryMrpSavingsRow");
    if (mrpRow) {
      mrpRow.style.display = m.mrpSavings > 0 ? "flex" : "none";
      $("#summaryMrpSavingsVal").textContent = `−${formatINR(m.mrpSavings)}`;
    }

    const bundleRow = $("#summaryBundleRow");
    if (bundleRow) {
      bundleRow.style.display = m.autoBundleDiscount > 0 ? "flex" : "none";
      $("#summaryBundleVal").textContent = `−${formatINR(m.autoBundleDiscount)}`;
    }

    const appliedCoupon = S.getAppliedCoupon();
    const couponPill = $("#appliedCouponPill");
    if (couponPill) {
      if (appliedCoupon) {
        couponPill.style.display = "flex";
        $("#appliedCouponCodeDisplay").textContent = appliedCoupon.code;
        $("#appliedCouponDescDisplay").textContent = appliedCoupon.label || `${appliedCoupon.value}% Off`;
      } else {
        couponPill.style.display = "none";
      }
    }

    const discRow = $("#summaryDiscountRow");
    if (discRow) {
      discRow.style.display = m.couponDiscount > 0 && appliedCoupon ? "flex" : "none";
      if (appliedCoupon) $("#discountCodeName").textContent = appliedCoupon.code;
      $("#summaryDiscountVal").textContent = `−${formatINR(m.couponDiscount)}`;
    }

    const gwRow = $("#summaryGiftWrapRow");
    if (gwRow) {
      gwRow.style.display = m.wrapSelected ? "flex" : "none";
      $("#summaryGiftWrapVal").textContent = `+${formatINR(m.giftWrapFee)}`;
    }

    $("#summaryGrandTotalVal").textContent = formatINR(m.grandTotal);
    $("#upiPayableAmountDisplay").textContent = formatINR(m.grandTotal);

    updatePayButtonLabel(m.grandTotal);
    updateDynamicUpiQr(m.grandTotal);
  }

  function setupPaymentMethodTabs() {
    const radios = $$('input[name="paymentMethod"]');
    const upiPanel = $("#upiDynamicPanel");
    const rzpPanel = $("#razorpayOnlinePanel");

    function updateMethodView(selected) {
      checkoutState.paymentMethod = selected;
      $$(".pay-method-option").forEach((label) => {
        const inp = label.querySelector('input[name="paymentMethod"]');
        label.classList.toggle("active", Boolean(inp && inp.value === selected));
      });
      if (rzpPanel) {
        rzpPanel.style.display = selected === "razorpay" ? "block" : "none";
      }
      if (upiPanel) {
        upiPanel.style.display = selected === "upi" ? "block" : "none";
      }
      updatePayButtonLabel(S.getCartMetrics().grandTotal);
    }

    radios.forEach((r) => r.addEventListener("change", (e) => updateMethodView(e.target.value)));

    $("#copyUpiIdBtn")?.addEventListener("click", async () => {
      const vpa = (cfg.UPI_ID || "8910297699@slc").trim();
      try {
        await navigator.clipboard.writeText(vpa);
        showToast(`Copied UPI ID: ${vpa}`);
      } catch {
        showToast(`UPI ID: ${vpa}`);
      }
    });

    const checkedRadio = radios.find((r) => r.checked);
    updateMethodView(checkedRadio ? checkedRadio.value : "razorpay");
  }

  function setupCouponHandlers() {
    function applyCode(raw) {
      const code = (raw || "").trim().toUpperCase();
      if (!code) {
        showToast("Enter a coupon code (e.g. WELCOME10)");
        return;
      }
      const match = (cfg.COUPONS || {})[code];
      if (match) {
        S.setAppliedCoupon({ code, value: match.value || 10, label: match.label || "10% Off" });
        const input = $("#couponCodeInput");
        if (input) input.value = "";
        showToast(`🎉 Coupon "${code}" applied! 10% OFF unlocked.`);
        renderOrderSummary();
      } else {
        showToast(`Invalid coupon "${code}". Try WELCOME10`);
      }
    }

    $("#applyCouponBtn")?.addEventListener("click", () => applyCode($("#couponCodeInput")?.value));
    $("#couponCodeInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyCode($("#couponCodeInput")?.value);
      }
    });
    $("#removeCouponBtn")?.addEventListener("click", () => {
      S.setAppliedCoupon(null);
      showToast("Coupon removed.");
      renderOrderSummary();
    });
  }

  function setupFormValidation() {
    const form = $("#checkoutForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      showApiError("");
      $$(".form-error").forEach((el) => (el.textContent = ""));
      $$(".form-group").forEach((el) => el.classList.remove("has-error"));

      const fullName = ($("#custFullName")?.value || "").trim();
      const phone = ($("#custPhone")?.value || "").trim().replace(/\D/g, "");
      const email = ($("#custEmail")?.value || "").trim();
      const address = ($("#custAddress")?.value || "").trim();
      const landmark = ($("#custLandmark")?.value || "").trim();
      const pincode = ($("#custPincode")?.value || "").trim().replace(/\D/g, "");
      const city = ($("#custCity")?.value || "").trim();
      const state = ($("#custState")?.value || "").trim();
      const utr = ($("#utrNumberInput")?.value || "").trim();

      let hasError = false;
      function setError(fieldId, errorId, msg) {
        const err = $(`#${errorId}`);
        const inp = $(`#${fieldId}`);
        if (err) err.textContent = msg;
        if (inp) inp.closest(".form-group")?.classList.add("has-error");
        if (!hasError && inp) inp.focus();
        hasError = true;
      }

      if (fullName.length < 2) setError("custFullName", "err-fullName", "Enter full name (min 2 letters)");
      if (!/^[6-9]\d{9}$/.test(phone)) setError("custPhone", "err-phone", "Enter a valid 10-digit Indian mobile number");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) setError("custEmail", "err-email", "Enter a valid email address");
      if (address.length < 5) setError("custAddress", "err-address", "Enter complete street/house address");
      if (!/^\d{6}$/.test(pincode)) setError("custPincode", "err-pincode", "Enter a valid 6-digit Indian PIN code");
      if (city.length < 2) setError("custCity", "err-city", "Enter your city / district");
      if (!state) setError("custState", "err-state", "Select your state / union territory");

      if (hasError) {
        showToast("Please complete all required shipping fields.");
        return;
      }

      const cart = getCart();
      if (cart.length === 0) {
        showToast("Your cart is empty.");
        return;
      }

      const m = S.getCartMetrics();
      const appliedCoupon = S.getAppliedCoupon();
      const giftNote = S.getGiftMessage();
      let attribution = null;
      try {
        const attr = sessionStorage.getItem(cfg.attributionKey || "lavanya_attribution_v1");
        if (attr) attribution = JSON.parse(attr);
      } catch {}

      const submitBtn = $("#placeOrderBtn");
      const orderPayload = {
        customer: { name: fullName, phone, email, address, landmark, pincode, city, state },
        items: cart,
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        giftWrap: Boolean(m.wrapSelected),
        giftMessage: giftNote || "",
        paymentMethod: checkoutState.paymentMethod,
        utrNumber: checkoutState.paymentMethod === "upi" && utr ? utr : null,
        gstNumber: cfg.GST_NUMBER || "",
        attribution,
      };

      function resetBtn() {
        submitBtn.disabled = false;
        updatePayButtonLabel(m.grandTotal);
      }

      function finalizeOrderSuccess(savedOrder) {
        S.saveCart([]);
        S.setGiftWrapSelected(false);
        S.setGiftMessage("");
        S.setAppliedCoupon(null);
        if (window.fbq) {
          window.fbq("track", "Purchase", { value: savedOrder.total, currency: "INR" });
        }
        window.location.href = `order-confirmed.html?orderId=${encodeURIComponent(savedOrder.orderId)}`;
      }

      if (checkoutState.paymentMethod === "razorpay") {
        submitBtn.disabled = true;
        submitBtn.textContent = "Opening Razorpay Checkout...";

        try {
          if (typeof window.Razorpay !== "function") {
            throw new Error("Razorpay checkout script failed to load. Check your connection or disable ad blockers and retry.");
          }

          const createResp = await fetch("/api/payments/razorpay/create-order", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(orderPayload),
          });
          const createData = await createResp.json().catch(() => null);

          if (createResp.status === 401) {
            showToast("Your login session expired. Sign in to complete checkout — your cart is saved!");
            window.location.replace("/login?next=/checkout");
            return;
          }
          if (createResp.status === 403 && createData?.code === "EMAIL_NOT_VERIFIED") {
            showToast("Please verify your email with the 6-digit OTP first — your cart stays saved!");
            window.location.replace("/login?verify=email&next=/checkout");
            return;
          }
          if (!createResp.ok || !createData?.razorpayOrderId || !createData?.keyId) {
            const errMsg = createData?.error || createData?.message || `Could not start online payment (HTTP ${createResp.status}).`;
            showApiError(errMsg);
            showToast(errMsg);
            resetBtn();
            return;
          }

          const rzpOptions = {
            key: createData.keyId,
            amount: createData.amount,
            currency: createData.currency || "INR",
            name: cfg.STORE_NAME || "Lavanya Creation",
            description: `Order #${createData.localOrderId} • Billed by ${cfg.LEGAL_ENTITY || "Urban Store"}`,
            image: `${window.location.origin}/images/logo-sm.webp`,
            order_id: createData.razorpayOrderId,
            prefill: {
              name: fullName,
              email,
              contact: `+91${phone}`,
            },
            notes: {
              local_order_id: createData.localOrderId,
              billing_entity: cfg.LEGAL_ENTITY || "Urban Store",
            },
            theme: { color: "#4A1230" },
            modal: {
              ondismiss: () => {
                showToast("Payment cancelled. Your shopping bag is still intact.");
                resetBtn();
              },
            },
            handler: async (response) => {
              submitBtn.disabled = true;
              submitBtn.textContent = "Verifying Payment...";
              try {
                const verifyResp = await fetch("/api/payments/razorpay/verify", {
                  method: "POST",
                  credentials: "include",
                  headers: { "Content-Type": "application/json", Accept: "application/json" },
                  body: JSON.stringify({
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    localOrderId: createData.localOrderId,
                  }),
                });
                const verifyData = await verifyResp.json().catch(() => null);
                if (!verifyResp.ok || !verifyData?.verified || !verifyData?.order) {
                  const errMsg = verifyData?.error || "Payment verification failed. Contact Lavanya Creation if debited.";
                  showApiError(errMsg);
                  showToast(errMsg);
                  resetBtn();
                  return;
                }
                finalizeOrderSuccess(verifyData.order);
              } catch (verr) {
                const errMsg = `Could not verify payment (${verr?.message || "network error"}). Please contact Lavanya Creation support.`;
                showApiError(errMsg);
                showToast(errMsg);
                resetBtn();
              }
            },
          };

          const rzpInstance = new window.Razorpay(rzpOptions);
          rzpInstance.on("payment.failed", (resp) => {
            const failMsg = resp?.error?.description || "Payment was not completed. Your cart items are still saved.";
            showApiError(failMsg);
            showToast(failMsg);
            resetBtn();
          });
          rzpInstance.open();
        } catch (err) {
          const errMsg = err?.message || "Unable to open Razorpay checkout right now.";
          showApiError(errMsg);
          showToast(errMsg);
          resetBtn();
        }
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Placing Your Order...";

      try {
        const resp = await fetch("/api/orders", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(orderPayload),
        });

        const data = await resp.json().catch(() => null);
        if (resp.status === 401) {
          showToast("Your login session expired. Sign in to complete checkout — your cart is saved!");
          window.location.replace("/login?next=/checkout");
          return;
        }
        if (resp.status === 403 && data?.code === "EMAIL_NOT_VERIFIED") {
          showToast("Please verify your email with the 6-digit OTP first — your cart stays saved!");
          window.location.replace("/login?verify=email&next=/checkout");
          return;
        }
        if (!resp.ok || !data?.order) {
          const errMsg = data?.error || data?.message || `Server returned HTTP ${resp.status}. Order was NOT placed.`;
          showApiError(errMsg);
          showToast(errMsg);
          resetBtn();
          return;
        }

        finalizeOrderSuccess(data.order);
      } catch (err) {
        const errMsg = `Unable to complete your order right now (${err?.message || "network error"}). Please try again.`;
        showApiError(errMsg);
        showToast("Checkout is temporarily unavailable. Please retry in a moment.");
        resetBtn();
      }
    });
  }

  function applyAuthenticatedCheckoutUser(user) {
    const nameInp = $("#custFullName");
    const emailInp = $("#custEmail");
    if (nameInp && !nameInp.value.trim() && user.name) nameInp.value = user.name;
    if (emailInp && !emailInp.value.trim() && user.email) emailInp.value = user.email;

    const banner = $("#checkoutAuthBanner");
    if (banner) {
      banner.innerHTML = `
        <span>Signed in as <strong>${S.escapeHtml(user.name || "")} (${S.escapeHtml(user.email || "")})</strong> — required 10-digit mobile number below is for courier &amp; COD confirmation.</span>
        <button type="button" id="checkoutSwitchAccountBtn" class="btn btn-outline-plum btn-sm" style="padding:5px 12px; font-size:12px;">Switch Account</button>
      `;
      $("#checkoutSwitchAccountBtn")?.addEventListener("click", async () => {
        if (S?.performLogout) await S.performLogout();
      });
    }
  }

  async function init() {
    // 1. Compulsory Login Gate before checkout (preserves cart in localStorage)
    const authGate = $("#checkoutAuthChecking");
    const sess = S?.fetchAuthSession ? await S.fetchAuthSession() : { user: null };
    if (!sess || !sess.user) {
      window.location.replace("/login?next=/checkout");
      return;
    }
    if (!sess.user.emailVerified) {
      window.location.replace("/login?verify=email&next=/checkout");
      return;
    }

    if (authGate) authGate.style.display = "none";

    // 2. Empty cart check after auth passes
    if (getCart().length === 0) {
      $("#checkoutEmptyState").style.display = "block";
      $("#checkoutGrid").style.display = "none";
      return;
    }

    $("#checkoutGrid").style.display = "grid";
    renderOrderSummary();
    setupPaymentMethodTabs();
    setupCouponHandlers();
    setupFormValidation();
    applyAuthenticatedCheckoutUser(sess.user);
    window.addEventListener("lavanya:cart-changed", renderOrderSummary);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
