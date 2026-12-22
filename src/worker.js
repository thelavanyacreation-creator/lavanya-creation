/**
 * Lavanya Creation (Urban Store) — Cloudflare Worker API & Neon Edge Bridge
 *
 * Routes:
 *   GET  /api/health
 *   GET  /api/products
 *   GET  /api/products/:id
 *   POST /api/orders
 *   GET  /api/orders
 *   GET  /api/orders/:orderId
 *   *    /api/auth/*   (Proxied to Neon Managed Better Auth -> neon_auth schema)
 *   *    /*            (Served by Cloudflare Workers Static Assets)
 */

import { neon } from "@neondatabase/serverless";

const COUPONS = {
  WELCOME10: { code: "WELCOME10", type: "percent", value: 10, label: "10% Off First Order" },
};

const GIFT_WRAP_FEE = 49;
const GIFT_BOX_SIZE = 3;
const GIFT_BOX_DISCOUNT_PERCENT = 10;

function jsonResponse(data, status = 200, extraHeaders = {}) {
  const headers = new Headers(extraHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}

function getSql(env) {
  const dbUrl = (env.DATABASE_URL || "").trim();
  if (!dbUrl) {
    throw new Error("DATABASE_URL secret/env is not configured on Worker.");
  }
  return neon(dbUrl);
}

function mapProductRow(row) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    packInfo: row.pack_info || "",
    category: row.category,
    categories: Array.isArray(row.categories) ? row.categories : [],
    styleTag: row.style_tag || "",
    budgetTag: row.budget_tag || undefined,
    price: Number(row.price),
    mrp: Number(row.mrp),
    rating: Number(row.rating),
    reviews: Number(row.reviews),
    inStock: Boolean(row.in_stock),
    isFeatured: Boolean(row.is_featured),
    isAddOn: Boolean(row.is_add_on),
    isMysteryBox: Boolean(row.is_mystery_box),
    giftBoxEligible: Boolean(row.gift_box_eligible),
    images: Array.isArray(row.images) ? row.images : [],
    description: row.description || "",
    careTips: row.care_tips || "",
  };
}

function mapOrderRow(row) {
  const created = row.created_at ? new Date(row.created_at) : new Date();
  return {
    orderId: row.order_id,
    userId: row.user_id || null,
    userEmail: row.user_email || row.customer_email || null,
    soldBy: row.sold_by || "Urban Store",
    gstNumber: row.gst_number || "",
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email,
      address: row.shipping_address,
      landmark: row.landmark || "",
      city: row.city,
      state: row.state,
      pincode: row.pincode,
    },
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal),
    autoBundleDiscount: Number(row.auto_bundle_discount || 0),
    bundleDiscountTotal: Number(row.bundle_discount_total || 0),
    discount: Number(row.coupon_discount || 0),
    couponCode: row.coupon_code || null,
    giftWrapFee: Number(row.gift_wrap_fee || 0),
    giftMessage: row.gift_message || "",
    shippingFee: Number(row.shipping_fee || 0),
    total: Number(row.total),
    paymentMethod: row.payment_method,
    paymentMethodLabel: row.payment_method_label,
    utrNumber: row.utr_number || null,
    status: row.status,
    attribution: row.attribution || null,
    formattedDate: created.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }),
    createdAt: created.toISOString(),
  };
}

/**
 * Rewrite incoming Cookie header so local http:// proxy prefix `lavanya_sec_`
 * is restored to `__Secure-` expected by Neon Auth.
 */
function buildUpstreamCookieHeader(rawCookie) {
  if (!rawCookie) return "";
  return rawCookie
    .split(/;\s*/)
    .map((pair) => {
      if (pair.startsWith("lavanya_sec_")) {
        return `__Secure-${pair.slice("lavanya_sec_".length)}`;
      }
      return pair;
    })
    .join("; ");
}

/**
 * Rewrite Better Auth Set-Cookie attributes cleanly for first-party local dev (http)
 * and production custom domain (https).
 */
function rewriteSetCookieForClient(rawCookie, isHttps) {
  let out = rawCookie.replace(/;\s*Domain=[^;]+/gi, "");
  // Strip Partitioned so local http:// dev and first-party origins never reject cookies
  out = out.replace(/;\s*Partitioned\b/gi, "");
  if (!isHttps) {
    out = out.replace(/^__Secure-/i, "lavanya_sec_");
    out = out.replace(/;\s*Secure\b/gi, "");
    out = out.replace(/;\s*SameSite=None\b/gi, "; SameSite=Lax");
  } else {
    out = out.replace(/;\s*SameSite=None\b/gi, "; SameSite=Lax");
  }
  return out;
}

function normalizeAuthPath(pathname) {
  let sub = pathname.replace(/^\/api\/auth\/?/, "");
  if (sub === "signup") sub = "sign-up/email";
  else if (sub === "login") sub = "sign-in/email";
  else if (sub === "logout") sub = "sign-out";
  else if (sub === "session") sub = "get-session";
  return sub;
}

async function handleAuthProxy(request, env, reqUrl) {
  const authBase = (env.NEON_AUTH_BASE_URL || "").replace(/\/+$/, "");
  if (!authBase) {
    return jsonResponse({ error: "NEON_AUTH_BASE_URL is not configured." }, 500);
  }

  const subPath = normalizeAuthPath(reqUrl.pathname);
  const targetUrl = `${authBase}/${subPath}${reqUrl.search}`;

  const headers = new Headers();
  const contentType = request.headers.get("Content-Type");
  if (contentType) headers.set("Content-Type", contentType);
  headers.set("Accept", "application/json");
  headers.set("Origin", request.headers.get("Origin") || reqUrl.origin);

  const authz = request.headers.get("Authorization");
  if (authz) headers.set("Authorization", authz);

  const rawCookie = request.headers.get("Cookie");
  if (rawCookie) headers.set("Cookie", buildUpstreamCookieHeader(rawCookie));

  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  const upstreamResp = await fetch(targetUrl, init);
  const respHeaders = new Headers();
  const upstreamCt = upstreamResp.headers.get("Content-Type");
  respHeaders.set("Content-Type", upstreamCt || "application/json; charset=utf-8");
  respHeaders.set("Cache-Control", "no-store");

  for (const h of ["set-auth-jwt", "set-auth-token"]) {
    const hv = upstreamResp.headers.get(h);
    if (hv) respHeaders.set(h, hv);
  }

  const isHttps = reqUrl.protocol === "https:";
  const setCookies =
    typeof upstreamResp.headers.getSetCookie === "function"
      ? upstreamResp.headers.getSetCookie()
      : [];
  for (const sc of setCookies) {
    respHeaders.append("Set-Cookie", rewriteSetCookieForClient(sc, isHttps));
  }

  // Ensure client cookies clear cleanly on sign-out even over http://
  if (subPath === "sign-out" && upstreamResp.ok && setCookies.length === 0) {
    respHeaders.append(
      "Set-Cookie",
      "lavanya_sec_neon-auth.session_token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"
    );
  }

  const bodyText = await upstreamResp.text();
  return new Response(bodyText, {
    status: upstreamResp.status,
    headers: respHeaders,
  });
}

async function resolveAuthenticatedSession(request, env, reqUrl) {
  const rawCookie = request.headers.get("Cookie") || "";
  const authz = request.headers.get("Authorization") || "";
  if (!rawCookie && !authz) return null;

  const authBase = (env.NEON_AUTH_BASE_URL || "").replace(/\/+$/, "");
  if (!authBase) return null;

  const headers = new Headers({
    Accept: "application/json",
    Origin: request.headers.get("Origin") || reqUrl.origin,
  });
  if (rawCookie) headers.set("Cookie", buildUpstreamCookieHeader(rawCookie));
  if (authz) headers.set("Authorization", authz);

  try {
    const r = await fetch(`${authBase}/get-session`, { method: "GET", headers });
    if (!r.ok) return null;
    const data = await r.json();
    if (data && data.user && data.user.id) return data;
    return null;
  } catch {
    return null;
  }
}

async function handleGetProducts(env, reqUrl, productId = null) {
  const sql = getSql(env);

  if (productId) {
    const rows = await sql`SELECT * FROM public.products WHERE id = ${productId} LIMIT 1`;
    if (rows.length === 0) {
      return jsonResponse({ error: "Product not found." }, 404);
    }
    return jsonResponse({ product: mapProductRow(rows[0]) });
  }

  const rows = await sql`
    SELECT * FROM public.products
    ORDER BY in_stock DESC, is_featured DESC, reviews DESC, name ASC
  `;
  let items = rows.map(mapProductRow);

  const cat = (reqUrl.searchParams.get("category") || "").trim().toLowerCase();
  if (cat && cat !== "all") {
    items = items.filter((p) => {
      if (cat === "gift-addons") return p.isAddOn || p.category === "gift-addons";
      return p.category === cat || (Array.isArray(p.categories) && p.categories.includes(cat));
    });
  }

  const search = (reqUrl.searchParams.get("search") || "").trim().toLowerCase();
  if (search) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.styleTag.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search)
    );
  }

  return jsonResponse({ products: items, count: items.length });
}

function generateOrderId() {
  const bytes = new Uint16Array(1);
  crypto.getRandomValues(bytes);
  const num = 1000 + (bytes[0] % 9000);
  return `LC-2026-${num}`;
}

async function requireVerifiedUser(request, env, reqUrl) {
  if (!(env.NEON_AUTH_BASE_URL || "").trim()) {
    return {
      ok: false,
      response: jsonResponse({ error: "Server authentication is not configured." }, 500),
    };
  }

  const authSession = await resolveAuthenticatedSession(request, env, reqUrl);
  const user = authSession?.user || authSession?.session?.user || null;
  if (!user || !user.id) {
    return {
      ok: false,
      response: jsonResponse(
        {
          error: "Please log in before placing an order.",
          code: "UNAUTHORIZED",
        },
        401
      ),
    };
  }

  if (!user.emailVerified) {
    return {
      ok: false,
      response: jsonResponse(
        {
          error: "Please verify your email with the 6-digit OTP before placing an order.",
          code: "EMAIL_NOT_VERIFIED",
        },
        403
      ),
    };
  }

  return { ok: true, user, session: authSession?.session || null };
}

async function handleCreateOrder(request, env, reqUrl) {
  // Enforce compulsory Better Auth session + verified email server-side
  const authCheck = await requireVerifiedUser(request, env, reqUrl);
  if (!authCheck.ok) {
    return authCheck.response;
  }
  const authUser = authCheck.user;
  const userId = authUser.id;
  const authEmail = String(authUser.email || "").trim().toLowerCase();

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const cust = body.customer || {};
  const name = String(cust.name || body.fullName || authUser.name || "").trim();
  const phone = String(cust.phone || body.phone || "").trim().replace(/\D/g, "");
  const email = String(cust.email || body.email || authEmail || "").trim().toLowerCase();
  const userEmail = authEmail || email;
  const address = String(cust.address || body.address || "").trim();
  const landmark = String(cust.landmark || body.landmark || "").trim();
  const pincode = String(cust.pincode || body.pincode || "").trim().replace(/\D/g, "");
  const city = String(cust.city || body.city || "").trim();
  const state = String(cust.state || body.state || "").trim();
  const paymentMethod = body.paymentMethod === "cod" ? "cod" : body.paymentMethod === "upi" ? "upi" : "";
  const utrNumber = paymentMethod === "upi" && body.utrNumber ? String(body.utrNumber).trim() : null;
  const giftWrap = Boolean(body.giftWrap);
  const giftMessage = String(body.giftMessage || "").trim().slice(0, 500);
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (name.length < 2) return jsonResponse({ error: "Full name is required (min 2 letters)." }, 400);
  if (!/^[6-9]\d{9}$/.test(phone)) return jsonResponse({ error: "Valid 10-digit Indian mobile number is required." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResponse({ error: "Valid email address is required." }, 400);
  if (address.length < 5) return jsonResponse({ error: "Complete street address is required." }, 400);
  if (!/^\d{6}$/.test(pincode)) return jsonResponse({ error: "Valid 6-digit Indian PIN code is required." }, 400);
  if (city.length < 2 || !state) return jsonResponse({ error: "City and State are required." }, 400);
  if (!paymentMethod) return jsonResponse({ error: "Payment method must be 'upi' or 'cod'." }, 400);
  if (rawItems.length === 0) return jsonResponse({ error: "Cart cannot be empty." }, 400);

  const sql = getSql(env);
  const dbProductRows = await sql`SELECT * FROM public.products`;
  const catalogById = new Map(dbProductRows.map((r) => [r.id, r]));

  const normalizedItems = [];
  let saleTotal = 0;
  let explicitComboSavings = 0;
  let regularGiftQty = 0;
  let regularGiftSubtotal = 0;

  for (const item of rawItems) {
    const qty = Math.max(1, Math.min(20, Math.round(Number(item.qty) || 1)));
    const keyOrId = String(item.productId || item.id || item.key || "").trim();

    if (item.isGiftBox || keyOrId.startsWith("giftbox-")) {
      let bundleIds = Array.isArray(item.bundleItemIds)
        ? item.bundleItemIds.map((x) => String(x).trim()).filter(Boolean)
        : [];
      if (bundleIds.length === 0 && keyOrId.startsWith("giftbox-")) {
        bundleIds = keyOrId
          .slice("giftbox-".length)
          .split("+")
          .map((x) => x.trim())
          .filter(Boolean);
      }
      if (bundleIds.length < GIFT_BOX_SIZE) {
        return jsonResponse({ error: "Custom Gift Box requires at least 3 valid products." }, 400);
      }

      const picks = [];
      for (const bid of bundleIds) {
        const prod = catalogById.get(bid);
        if (!prod || !prod.in_stock) {
          return jsonResponse({ error: `Gift box item '${bid}' is unavailable.` }, 400);
        }
        picks.push(prod);
      }

      const rawPriceSum = picks.reduce((sum, p) => sum + Number(p.price), 0);
      const rawMrpSum = picks.reduce((sum, p) => sum + Number(p.mrp), 0);
      const comboDiscount = Math.round((rawPriceSum * GIFT_BOX_DISCOUNT_PERCENT) / 100);
      const unitPrice = rawPriceSum - comboDiscount;
      const firstImg = Array.isArray(picks[0].images) && picks[0].images[0] ? picks[0].images[0].src : "images/logo-sm.webp";

      saleTotal += unitPrice * qty;
      explicitComboSavings += comboDiscount * qty;

      normalizedItems.push({
        key: keyOrId || `giftbox-${picks.map((p) => p.id).sort().join("+")}`,
        productId: keyOrId || `giftbox-${picks.map((p) => p.id).sort().join("+")}`,
        bundleItemIds: picks.map((p) => p.id),
        isGiftBox: true,
        isAddOn: false,
        isMysteryBox: false,
        name: "Custom 3-Piece Luxury Gift Box (10% OFF)",
        packInfo: picks.map((p) => p.name).join(" + "),
        image: firstImg,
        price: unitPrice,
        mrp: rawMrpSum,
        comboSavings: comboDiscount,
        qty,
      });
      continue;
    }

    const prod = catalogById.get(keyOrId);
    if (!prod) {
      return jsonResponse({ error: `Unknown product '${keyOrId}'.` }, 400);
    }
    if (!prod.in_stock) {
      return jsonResponse({ error: `Product '${prod.name}' is currently out of stock.` }, 400);
    }

    const unitPrice = Number(prod.price);
    const unitMrp = Number(prod.mrp);
    const firstImg = Array.isArray(prod.images) && prod.images[0] ? prod.images[0].src : "images/logo-sm.webp";

    saleTotal += unitPrice * qty;
    if (!prod.is_add_on) {
      regularGiftQty += qty;
      regularGiftSubtotal += unitPrice * qty;
    }

    normalizedItems.push({
      key: prod.id,
      productId: prod.id,
      isGiftBox: false,
      isAddOn: Boolean(prod.is_add_on),
      isMysteryBox: Boolean(prod.is_mystery_box),
      name: prod.name,
      packInfo: prod.pack_info || prod.style_tag || "",
      image: firstImg,
      price: unitPrice,
      mrp: unitMrp,
      comboSavings: 0,
      qty,
    });
  }

  const autoBundleDiscount =
    regularGiftQty >= GIFT_BOX_SIZE
      ? Math.round((regularGiftSubtotal * GIFT_BOX_DISCOUNT_PERCENT) / 100)
      : 0;
  const bundleDiscountTotal = explicitComboSavings + autoBundleDiscount;
  const netMerchSubtotal = Math.max(0, saleTotal - autoBundleDiscount);

  const rawCoupon = body.couponCode ? String(body.couponCode).trim().toUpperCase() : "";
  const validCoupon = rawCoupon && COUPONS[rawCoupon] ? COUPONS[rawCoupon] : null;
  const couponDiscount = validCoupon
    ? Math.round((netMerchSubtotal * Number(validCoupon.value)) / 100)
    : 0;

  const giftWrapFee = giftWrap ? GIFT_WRAP_FEE : 0;
  const shippingFee = 0;
  const total = Math.max(0, netMerchSubtotal - couponDiscount + giftWrapFee);

  const isUpi = paymentMethod === "upi";
  const paymentMethodLabel = isUpi ? "Pay via UPI (Instant QR / UPI App)" : "Cash on Delivery (COD)";
  const status = isUpi
    ? utrNumber
      ? "Paid via UPI (UTR Submitted)"
      : "Confirmed (UPI Selected)"
    : "Confirmed (Cash on Delivery)";

  // Generate collision-free Order ID
  let orderId = generateOrderId();
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await sql`SELECT 1 FROM public.orders WHERE order_id = ${orderId} LIMIT 1`;
    if (exists.length === 0) break;
    orderId = `LC-2026-${Math.floor(1000 + Math.random() * 9000)}-${attempt + 1}`;
  }

  const attributionJson = body.attribution ? JSON.stringify(body.attribution) : null;
  const itemsJson = JSON.stringify(normalizedItems);

  const txResults = await sql.transaction((txn) => [
    txn`
      INSERT INTO public.orders (
        order_id, user_id, user_email, sold_by, gst_number,
        customer_name, customer_phone, customer_email,
        shipping_address, landmark, city, state, pincode,
        items, subtotal, auto_bundle_discount, bundle_discount_total,
        coupon_discount, coupon_code, gift_wrap_fee, gift_message,
        shipping_fee, total, payment_method, payment_method_label,
        utr_number, status, attribution
      )
      VALUES (
        ${orderId}, ${userId}, ${userEmail}, ${"Urban Store"}, ${String(body.gstNumber || "")},
        ${name}, ${phone}, ${email},
        ${address}, ${landmark}, ${city}, ${state}, ${pincode},
        ${itemsJson}::jsonb, ${saleTotal}, ${autoBundleDiscount}, ${bundleDiscountTotal},
        ${couponDiscount}, ${validCoupon ? validCoupon.code : null}, ${giftWrapFee}, ${giftMessage},
        ${shippingFee}, ${total}, ${paymentMethod}, ${paymentMethodLabel},
        ${utrNumber}, ${status}, ${attributionJson}::jsonb
      )
      RETURNING *
    `,
    ...normalizedItems.map((it) =>
      txn`
        INSERT INTO public.order_items (
          order_id, product_id, product_name, pack_info,
          unit_price, qty, line_total, is_gift_box, metadata
        )
        VALUES (
          ${orderId}, ${it.productId}, ${it.name}, ${it.packInfo},
          ${it.price}, ${it.qty}, ${it.price * it.qty}, ${it.isGiftBox},
          ${it.bundleItemIds ? JSON.stringify({ bundleItemIds: it.bundleItemIds }) : null}::jsonb
        )
      `
    ),
  ]);

  const savedOrderRow = txResults[0][0];
  return jsonResponse({ ok: true, order: mapOrderRow(savedOrderRow) }, 201);
}

async function handleGetOrderById(request, env, reqUrl, rawOrderId) {
  const authSession = await resolveAuthenticatedSession(request, env, reqUrl);
  if (!authSession?.user?.id) {
    return jsonResponse(
      { error: "Authentication required to view order details.", code: "UNAUTHORIZED" },
      401
    );
  }

  const cleanId = decodeURIComponent(String(rawOrderId || "")).trim().toUpperCase().replace(/^#/, "");
  if (!cleanId) {
    return jsonResponse({ error: "Order ID is required." }, 400);
  }
  const sql = getSql(env);
  const rows = await sql`
    SELECT * FROM public.orders
    WHERE UPPER(order_id) = ${cleanId}
      AND (
        user_id = ${authSession.user.id}
        OR LOWER(COALESCE(user_email, '')) = ${String(authSession.user.email || "").toLowerCase()}
      )
    LIMIT 1
  `;
  if (rows.length === 0) {
    return jsonResponse({ error: `Order '${cleanId}' was not found for your account.` }, 404);
  }
  return jsonResponse({ order: mapOrderRow(rows[0]) });
}

async function handleListMyOrders(request, env, reqUrl) {
  const authSession = await resolveAuthenticatedSession(request, env, reqUrl);
  if (!authSession?.user?.id) {
    return jsonResponse({ error: "Authentication required to list your account orders." }, 401);
  }
  const sql = getSql(env);
  const rows = await sql`
    SELECT * FROM public.orders
    WHERE user_id = ${authSession.user.id}
    ORDER BY created_at DESC
    LIMIT 50
  `;
  return jsonResponse({ orders: rows.map(mapOrderRow) });
}

export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);
    const { pathname } = reqUrl;

    try {
      if (pathname === "/api/health" && request.method === "GET") {
        const sql = getSql(env);
        const rows = await sql`
          SELECT
            NOW() AS server_time,
            (SELECT COUNT(*)::int FROM public.products) AS products_count,
            (SELECT COUNT(*)::int FROM public.orders) AS orders_count,
            (SELECT COUNT(*)::int FROM neon_auth."user") AS auth_users_count
        `;
        return jsonResponse({ ok: true, database: "connected", stats: rows[0] });
      }

      if (pathname.startsWith("/api/auth/")) {
        return await handleAuthProxy(request, env, reqUrl);
      }

      if (pathname === "/api/products" && request.method === "GET") {
        return await handleGetProducts(env, reqUrl, null);
      }

      if (pathname.startsWith("/api/products/") && request.method === "GET") {
        const id = decodeURIComponent(pathname.slice("/api/products/".length)).trim();
        return await handleGetProducts(env, reqUrl, id);
      }

      if (pathname === "/api/orders" && request.method === "POST") {
        return await handleCreateOrder(request, env, reqUrl);
      }

      if (pathname === "/api/orders" && request.method === "GET") {
        return await handleListMyOrders(request, env, reqUrl);
      }

      if (pathname.startsWith("/api/orders/") && request.method === "GET") {
        const oid = pathname.slice("/api/orders/".length);
        return await handleGetOrderById(request, env, reqUrl, oid);
      }

      if (pathname.startsWith("/api/")) {
        return jsonResponse({ error: `API route not found: ${request.method} ${pathname}` }, 404);
      }

      // Serve static website files via Cloudflare Workers Static Assets
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error("Worker error:", err);
      return jsonResponse({ error: err?.message || "Internal server error" }, 500);
    }
  },
};
