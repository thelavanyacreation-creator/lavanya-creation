/**
 * Lavanya Creation — Customer Account Controller (js/account.js)
 * Directly calls Cloudflare Worker API (/api/auth/* & /api/orders) backed by Neon Auth & Neon Postgres.
 * Zero localStorage fallback for authentication or orders.
 */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const S = window.LavanyaStore;

  function showAuthError(msg) {
    const box = $("#authApiErrorBanner");
    if (!box) return;
    if (!msg) {
      box.style.display = "none";
      box.textContent = "";
      return;
    }
    box.style.display = "block";
    box.textContent = msg;
  }

  function extractErrorMessage(data, fallback) {
    if (!data) return fallback;
    if (typeof data.message === "string" && data.message) return data.message;
    if (typeof data.error === "string" && data.error) return data.error;
    if (data.error && typeof data.error.message === "string") return data.error.message;
    return fallback;
  }

  function setActiveTab(mode) {
    showAuthError("");
    const isSignIn = mode !== "signup";
    $("#tabSignInBtn")?.classList.toggle("active", isSignIn);
    $("#tabSignUpBtn")?.classList.toggle("active", !isSignIn);
    $("#tabSignInBtn")?.setAttribute("aria-selected", isSignIn ? "true" : "false");
    $("#tabSignUpBtn")?.setAttribute("aria-selected", !isSignIn ? "true" : "false");
    if ($("#signInForm")) $("#signInForm").style.display = isSignIn ? "block" : "none";
    if ($("#signUpForm")) $("#signUpForm").style.display = isSignIn ? "none" : "block";
  }

  async function loadAccountOrders() {
    const listEl = $("#accountOrdersList");
    if (!listEl) return;

    try {
      const resp = await fetch("/api/orders", {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        listEl.innerHTML = `<div class="api-error-banner">${S.escapeHtml(extractErrorMessage(data, "Unable to fetch orders from server."))}</div>`;
        return;
      }

      const orders = Array.isArray(data.orders) ? data.orders : [];
      if (orders.length === 0) {
        listEl.innerHTML = `
          <div style="padding:18px; background:var(--ivory-warm); border-radius:12px; margin-top:10px;">
            <p style="margin:0 0 10px; font-size:14px; color:var(--ink-secondary);">
              No orders linked to this account yet.
            </p>
            <a href="collections.html" class="btn btn-plum btn-sm">Explore Jewellery Collections →</a>
          </div>
        `;
        return;
      }

      listEl.innerHTML = orders
        .map(
          (o) => `
          <div class="account-order-row">
            <div>
              <h4>Order #${S.escapeHtml(o.orderId)}</h4>
              <div class="account-order-meta">
                ${S.escapeHtml(o.formattedDate || "")} • ${S.escapeHtml(o.status || "Confirmed")} •
                <strong>${S.formatINR(o.total)}</strong> (${(o.items || []).length} ${(o.items || []).length === 1 ? "line item" : "line items"})
              </div>
            </div>
            <a href="order-confirmed.html?orderId=${encodeURIComponent(o.orderId)}" class="btn btn-outline-plum btn-sm">
              View Receipt →
            </a>
          </div>
        `
        )
        .join("");
    } catch (err) {
      listEl.innerHTML = `<div class="api-error-banner">Network error contacting /api/orders: ${S.escapeHtml(err.message || "Unavailable")}</div>`;
    }
  }

  function renderSignedIn(user) {
    $("#authLoadingCard").style.display = "none";
    $("#authFormsShell").style.display = "none";
    $("#accountDashboardShell").style.display = "grid";

    $("#profileNameHeading").textContent = `Welcome, ${user.name || "Guest"}`;
    $("#profileEmailText").textContent = `${user.email || ""} • Account ID: ${user.id || ""}`;
    loadAccountOrders();
  }

  function renderSignedOut() {
    $("#authLoadingCard").style.display = "none";
    $("#accountDashboardShell").style.display = "none";
    $("#authFormsShell").style.display = "block";
  }

  function redirectIfRequested() {
    const params = new URLSearchParams(window.location.search);
    const next = (params.get("next") || params.get("redirect") || "").trim();
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      window.location.href = next;
      return true;
    }
    if (next && /^[a-zA-Z0-9_-]+(\.html)?(\?.*)?$/.test(next)) {
      window.location.href = next.startsWith("/") ? next : `/${next}`;
      return true;
    }
    return false;
  }

  async function redeemVerifierOnAccount() {
    const url = new URL(window.location.href);
    const verifier = url.searchParams.get("neon_auth_session_verifier");
    if (!verifier) return null;
    try {
      const resp = await fetch(`/api/auth/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const data = await resp.json().catch(() => null);
      url.searchParams.delete("neon_auth_session_verifier");
      window.history.replaceState({}, "", url.pathname + url.search);
      if (resp.ok && data?.user) return data;
    } catch {}
    return null;
  }

  async function bootAccount() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") {
      setActiveTab("signup");
    }

    $("#tabSignInBtn")?.addEventListener("click", () => setActiveTab("signin"));
    $("#tabSignUpBtn")?.addEventListener("click", () => setActiveTab("signup"));

    $("#accountGoogleSignInBtn")?.addEventListener("click", async () => {
      showAuthError("");
      const btn = $("#accountGoogleSignInBtn");
      const span = btn.querySelector("span");
      btn.disabled = true;
      if (span) span.textContent = "Redirecting to Google...";
      try {
        const nextRaw = (params.get("next") || params.get("redirect") || "/account.html").trim();
        const safeNext = nextRaw.startsWith("/") ? nextRaw : `/${nextRaw}`;
        const callbackURL = `${window.location.origin}/login?next=${encodeURIComponent(safeNext)}`;
        const resp = await fetch("/api/auth/sign-in/social", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ provider: "google", callbackURL }),
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data?.url) {
          showAuthError(extractErrorMessage(data, `Google sign-in failed (HTTP ${resp.status}).`));
          btn.disabled = false;
          if (span) span.textContent = "Continue with Google";
          return;
        }
        window.location.href = data.url;
      } catch (err) {
        showAuthError(`Google sign-in failed: ${err?.message || "network error"}`);
        btn.disabled = false;
        if (span) span.textContent = "Continue with Google";
      }
    });

    $("#signInForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showAuthError("");

      const email = ($("#signInEmail")?.value || "").trim();
      const password = $("#signInPassword")?.value || "";
      if (!email || !password) {
        showAuthError("Please enter both your email address and password.");
        return;
      }

      const btn = $("#signInSubmitBtn");
      btn.disabled = true;
      btn.textContent = "Signing In via Neon Auth...";

      try {
        const resp = await fetch("/api/auth/sign-in/email", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await resp.json().catch(() => null);

        if (!resp.ok || !data?.user) {
          showAuthError(extractErrorMessage(data, `Sign-in failed (HTTP ${resp.status}).`));
          return;
        }

        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        if (S?.showToast) S.showToast(`Signed in as ${data.user.name || data.user.email}`);
        if (!redirectIfRequested()) {
          renderSignedIn(data.user);
        }
      } catch (err) {
        showAuthError(`API error contacting /api/auth/sign-in/email: ${err.message || "Worker offline"}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "Sign In to Account →";
      }
    });

    $("#signUpForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showAuthError("");

      const name = ($("#signUpName")?.value || "").trim();
      const email = ($("#signUpEmail")?.value || "").trim();
      const password = $("#signUpPassword")?.value || "";

      if (name.length < 2) {
        showAuthError("Please enter your full name (minimum 2 characters).");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAuthError("Please enter a valid email address.");
        return;
      }
      if (password.length < 8) {
        showAuthError("Password must be at least 8 characters long.");
        return;
      }

      const btn = $("#signUpSubmitBtn");
      btn.disabled = true;
      btn.textContent = "Creating Account in Neon Auth...";

      try {
        const resp = await fetch("/api/auth/sign-up/email", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await resp.json().catch(() => null);

        if (!resp.ok || !data?.user) {
          showAuthError(extractErrorMessage(data, `Signup failed (HTTP ${resp.status}).`));
          return;
        }

        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        if (S?.showToast) S.showToast(`Welcome, ${data.user.name || data.user.email}! Account created.`);
        if (!redirectIfRequested()) {
          renderSignedIn(data.user);
        }
      } catch (err) {
        showAuthError(`API error contacting /api/auth/sign-up/email: ${err.message || "Worker offline"}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "Create Neon Account →";
      }
    });

    $("#signOutBtn")?.addEventListener("click", async () => {
      const btn = $("#signOutBtn");
      btn.disabled = true;
      btn.textContent = "Signing Out...";
      try {
        await fetch("/api/auth/sign-out", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        if (S?.showToast) S.showToast("Signed out.");
        renderSignedOut();
      } catch (err) {
        if (S?.showToast) S.showToast(`Sign out failed: ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "Sign Out";
      }
    });

    const verifiedOAuth = await redeemVerifierOnAccount();
    const sessionData = verifiedOAuth?.user
      ? verifiedOAuth
      : S?.fetchAuthSession
      ? await S.fetchAuthSession()
      : { user: null };
    if (sessionData && sessionData.user) {
      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      if (!redirectIfRequested()) {
        renderSignedIn(sessionData.user);
      }
    } else {
      renderSignedOut();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAccount);
  } else {
    bootAccount();
  }
})();
