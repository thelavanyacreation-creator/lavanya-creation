/**
 * Lavanya Creation — Printable Order Confirmation & Auto-WhatsApp Dispatch (order-confirmed.js)
 */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const cfg = window.STORE_CONFIG || {};
  const S = window.LavanyaStore;

  function formatINR(num) {
    return `₹${Math.round(Number(num) || 0).toLocaleString("en-IN")}`;
  }

  function formatLandmarkClean(lm) {
    if (!lm) return "";
    const trimmed = lm.trim();
    return /^near\s+/i.test(trimmed) ? `, ${trimmed}` : `, Near ${trimmed}`;
  }

  function buildWhatsAppOrderSummary(order) {
    const c = order.customer || {};
    const lines = [
      `✨ *NEW ORDER — ${cfg.STORE_NAME || "Lavanya Creation"}* ✨`,
      `Order ID: *#${order.orderId}*`,
      `Date: ${order.formattedDate || ""}`,
      `Sold & Billed By: ${order.soldBy || cfg.LEGAL_ENTITY || "Urban Store"}`,
      `───────────────────────`,
      `*CUSTOMER SHIPPING ADDRESS:*`,
      `👤 ${c.name || ""}`,
      `📞 +91 ${c.phone || ""}`,
      `📧 ${c.email || ""}`,
      `🏠 ${c.address || ""}${formatLandmarkClean(c.landmark)}`,
      `🏙️ ${c.city || ""}, ${c.state || ""} - ${c.pincode || ""}`,
      `───────────────────────`,
      `*ITEMS ORDERED:*`,
    ];

    (order.items || []).forEach((it, idx) => {
      lines.push(`${idx + 1}. *${it.name}* × ${it.qty} = *${formatINR(it.price * it.qty)}*`);
    });

    if (order.giftWrapFee > 0) lines.push(`🎁 Luxury Gift Wrap: +${formatINR(order.giftWrapFee)}`);
    if (order.giftMessage) lines.push(`💌 Gift Note: "${order.giftMessage}"`);
    if (order.autoBundleDiscount > 0) lines.push(`✨ 3-Item Bundle Discount (10%): -${formatINR(order.autoBundleDiscount)}`);
    if (order.discount > 0) lines.push(`🏷️ Coupon (${order.couponCode || "PROMO"}): -${formatINR(order.discount)}`);

    lines.push(`───────────────────────`);
    lines.push(`🚚 Shipping: *FREE (₹0)*`);
    lines.push(`💰 *Final Total: ${formatINR(order.total)}*`);
    lines.push(`💳 Payment Mode: ${order.paymentMethodLabel || order.paymentMethod}`);
    if (order.utrNumber) lines.push(`🔖 UTR Ref: ${order.utrNumber}`);
    lines.push(``);
    lines.push(`Please confirm receipt and dispatch my parcel from Kolkata! 🌸`);
    return lines.join("\n");
  }

  function initOrderConfirmation() {
    const params = new URLSearchParams(window.location.search);
    const urlOrderId = params.get("orderId");

    let order = null;
    if (S) {
      if (urlOrderId) order = S.findOrderById(urlOrderId);
      if (!order) {
        try {
          const rawLast = localStorage.getItem(cfg.lastOrderKey || "lavanya_last_order_v1");
          if (rawLast) order = JSON.parse(rawLast);
        } catch {}
      }
    }

    if (!order) {
      order = {
        orderId: "LC-2026-DEMO",
        soldBy: cfg.LEGAL_ENTITY || "Urban Store",
        gstNumber: cfg.GST_NUMBER || "",
        formattedDate: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        customer: {
          name: "Priyadarshini Mukherjee",
          phone: "9830012345",
          email: "priya@example.com",
          address: "24 Park Street",
          landmark: "Park Street Metro",
          city: "Kolkata",
          state: "West Bengal",
          pincode: "700016",
        },
        items: [
          {
            name: "Cute Twin-Panda Charm Bracelet & Pendant Combo",
            packInfo: "Combo of 2",
            image: "images/panda-combo-studio.webp",
            price: 299,
            qty: 1,
          },
        ],
        subtotal: 299,
        autoBundleDiscount: 0,
        discount: 30,
        couponCode: "WELCOME10",
        giftWrapFee: 0,
        giftMessage: "",
        total: 269,
        paymentMethod: "upi",
        paymentMethodLabel: "Pay via UPI (Instant QR / UPI App)",
        utrNumber: "",
        status: "Confirmed (Demo Preview)",
      };
    }

    const legalEntity = order.soldBy || cfg.LEGAL_ENTITY || "Urban Store";
    const gstNum = (order.gstNumber || cfg.GST_NUMBER || "").trim();

    $("#receiptSoldByPill").textContent = `Sold & Billed By: ${legalEntity}`;
    $("#receiptBillingEntityVal").textContent = legalEntity;

    const gstPill = $("#receiptGstinPill");
    if (gstPill) {
      if (gstNum) {
        gstPill.style.display = "inline-block";
        gstPill.textContent = `GSTIN: ${gstNum}`;
      } else {
        gstPill.style.display = "none";
      }
    }

    const c = order.customer || {};
    if (c.name) $("#confirmedTitle").textContent = `Thank You, ${c.name.split(" ")[0]}!`;
    $("#receiptOrderId").textContent = `Order #${order.orderId}`;
    $("#receiptOrderDate").textContent = `Date: ${order.formattedDate || ""}`;
    $("#receiptCustName").textContent = c.name || "Customer";
    $("#receiptCustPhone").textContent = `Phone: +91 ${c.phone || ""}`;
    $("#receiptCustEmail").textContent = `Email: ${c.email || ""}`;
    $("#receiptCustAddress").textContent = `${c.address || ""}${formatLandmarkClean(c.landmark)}`;
    $("#receiptCustCityState").textContent = `${c.city || ""}, ${c.state || ""} - ${c.pincode || ""}`;
    $("#receiptPaymentMode").textContent = order.paymentMethodLabel || order.paymentMethod;
    $("#receiptPaymentStatus").textContent = `✓ ${order.status || "Confirmed"}`;

    if (order.utrNumber) {
      $("#receiptUtrRow").style.display = "flex";
      $("#receiptUtrVal").textContent = order.utrNumber;
    }

    $("#receiptItemsBody").innerHTML = (order.items || [])
      .map(
        (item) => `
      <tr>
        <td>
          <div class="receipt-product-cell">
            <img src="${item.image || "images/logo-sm.webp"}" alt="${item.name}" class="receipt-thumb" width="44" height="44" />
            <div>
              <strong class="receipt-item-title">${item.name}</strong>
              <span class="receipt-item-pack">${item.packInfo || ""}</span>
            </div>
          </div>
        </td>
        <td style="text-align:center;">${item.qty}</td>
        <td style="text-align:right;">${formatINR(item.price)}</td>
        <td style="text-align:right; font-weight:600;">${formatINR(item.price * item.qty)}</td>
      </tr>
    `
      )
      .join("");

    if (order.giftMessage) {
      $("#receiptGiftMessageBlock").style.display = "block";
      $("#receiptGiftMessageText").textContent = `"${order.giftMessage}"`;
    }

    $("#receiptSubtotal").textContent = formatINR(order.subtotal);

    if (order.autoBundleDiscount > 0) {
      $("#receiptBundleRow").style.display = "flex";
      $("#receiptBundleVal").textContent = `−${formatINR(order.autoBundleDiscount)}`;
    }
    if (order.discount > 0) {
      $("#receiptDiscountRow").style.display = "flex";
      $("#receiptCouponName").textContent = order.couponCode || "PROMO";
      $("#receiptDiscountVal").textContent = `−${formatINR(order.discount)}`;
    }
    if (order.giftWrapFee > 0) {
      $("#receiptGiftWrapRow").style.display = "flex";
      $("#receiptGiftWrapVal").textContent = `+${formatINR(order.giftWrapFee)}`;
    }

    $("#receiptGrandTotal").textContent = formatINR(order.total);

    $("#sendWhatsAppBtn")?.addEventListener("click", () => {
      const encoded = encodeURIComponent(buildWhatsAppOrderSummary(order));
      const rawNum = String(cfg.WHATSAPP_NUMBER || "").replace(/[^\d]/g, "");
      const hasValidNum = rawNum.length >= 10 && !String(cfg.WHATSAPP_NUMBER).includes("X");
      window.open(
        hasValidNum ? `https://wa.me/${rawNum}?text=${encoded}` : `https://wa.me/?text=${encoded}`,
        "_blank",
        "noopener,noreferrer"
      );
      if (S) S.showToast("Opening WhatsApp with your full Order Receipt!");
    });

    $("#printReceiptBtn")?.addEventListener("click", () => window.print());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOrderConfirmation);
  } else {
    initOrderConfirmation();
  }
})();
