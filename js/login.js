/**
 * Lavanya Creation — Dedicated Compulsory Login Gate (js/login.js)
 * Supports Neon Managed Better Auth Google OAuth (social redirect + verifier exchange)
 * and Email & Password Sign-In / Sign-Up, preserving cart items and returning to ?next=/checkout.
 */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const S = window.LavanyaStore;

  function showError(msg) {
    const box = $("#loginErrorBanner");
    if (!box) return;
    if (!msg) {
      box.style.display = "none";
      box.textContent = "";
      return;
    }
    box.style.display = "block";
    box.textContent = msg;
  }

  function extractError(data, fallback) {
    if (!data) return fallback;
    if (typeof data.message === "string" && data.message) return data.message;
    if (typeof data.error === "string" && data.error) return data.error;
    if (data.error && typeof data.error.message === "string") return data.error.message;
    return fallback;
  }

  function getSafeNextUrl() {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get("next") || params.get("redirect") || "").trim();
    if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
      return raw;
    }
    if (raw && /^[a-zA-Z0-9_-]+(\.html)?(\?.*)?$/.test(raw)) {
      return `/${raw}`;
    }
    const cart = S?.loadCart ? S.loadCart() : [];
    return cart.length > 0 ? "/checkout" : "/account.html";
  }

  function toggleEmailMode(mode) {
    showError("");
    const isSignIn = mode !== "signup";
    $("#loginTabSignIn")?.classList.toggle("active", isSignIn);
    $("#loginTabSignUp")?.classList.toggle("active", !isSignIn);
    $("#loginTabSignIn")?.setAttribute("aria-selected", isSignIn ? "true" : "false");
    $("#loginTabSignUp")?.setAttribute("aria-selected", !isSignIn ? "true" : "false");
    if ($("#loginEmailForm")) $("#loginEmailForm").style.display = isSignIn ? "block" : "none";
    if ($("#signupEmailForm")) $("#signupEmailForm").style.display = isSignIn ? "none" : "block";
  }

  function updateBagNotice(nextUrl) {
    const box = $("#loginBagNotice");
    if (!box || !S?.getCartMetrics) return;
    const m = S.getCartMetrics();
    if (m.itemCount > 0 && nextUrl.includes("checkout")) {
      box.style.display = "flex";
      box.innerHTML = `🛍️ Your bag (${m.itemCount} ${m.itemCount === 1 ? "piece" : "pieces"}, ${S.formatINR(m.grandTotal)}) is saved and ready for checkout right after sign-in.`;
    } else if (nextUrl.includes("checkout")) {
      box.style.display = "flex";
      box.textContent = "🔒 Please sign in to protect your order & unlock instant checkout.";
    }
  }

  async function redeemVerifierIfPresent() {
    const url = new URL(window.location.href);
    const verifier = url.searchParams.get("neon_auth_session_verifier");
    const errParam = url.searchParams.get("error");
    if (errParam) {
      showError(`Google sign-in returned an error (${errParam}). Please try again.`);
    }
    if (!verifier) return null;

    const loadText = $("#loginLoadingText");
    if (loadText) loadText.textContent = "Completing Google sign-in...";

    try {
      const resp = await fetch(`/api/auth/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const data = await resp.json().catch(() => null);
      // Clean verifier param out of history regardless
      url.searchParams.delete("neon_auth_session_verifier");
      window.history.replaceState({}, "", url.pathname + url.search);
      if (resp.ok && data?.user) {
        return data;
      }
      if (data) {
        showError(extractError(data, "Could not verify Google OAuth session. Please try again."));
      }
    } catch (err) {
      showError(`Network error completing Google OAuth: ${err?.message || "retry"}`);
    }
    return null;
  }

  async function initLoginPage() {
    const nextUrl = getSafeNextUrl();
    updateBagNotice(nextUrl);

    // 1. Exchange Google OAuth verifier if returning from Neon Auth callback
    const verifiedSession = await redeemVerifierIfPresent();
    if (verifiedSession?.user) {
      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      window.location.replace(nextUrl);
      return;
    }

    // 2. Check existing active Better Auth session
    const active = S?.fetchAuthSession ? await S.fetchAuthSession() : { user: null };
    if (active?.user) {
      window.location.replace(nextUrl);
      return;
    }

    // 3. Render login options
    $("#loginLoadingCard").style.display = "none";
    $("#loginCardShell").style.display = "block";

    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") {
      toggleEmailMode("signup");
    }

    $("#loginTabSignIn")?.addEventListener("click", () => toggleEmailMode("signin"));
    $("#loginTabSignUp")?.addEventListener("click", () => toggleEmailMode("signup"));

    // Prominent Continue with Google CTA
    $("#googleSignInBtn")?.addEventListener("click", async () => {
      showError("");
      const btn = $("#googleSignInBtn");
      const labelSpan = btn.querySelector("span");
      btn.disabled = true;
      if (labelSpan) labelSpan.textContent = "Redirecting to Google...";

      try {
        const callbackURL = `${window.location.origin}/login?next=${encodeURIComponent(nextUrl)}`;
        const resp = await fetch("/api/auth/sign-in/social", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            provider: "google",
            callbackURL,
          }),
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data?.url) {
          showError(extractError(data, `Google sign-in could not start (HTTP ${resp.status}).`));
          btn.disabled = false;
          if (labelSpan) labelSpan.textContent = "Continue with Google";
          return;
        }
        window.location.href = data.url;
      } catch (err) {
        showError(`Unable to start Google sign-in: ${err?.message || "network error"}`);
        btn.disabled = false;
        if (labelSpan) labelSpan.textContent = "Continue with Google";
      }
    });

    // Email Sign In
    $("#loginEmailForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      const email = ($("#loginEmail")?.value || "").trim();
      const password = $("#loginPassword")?.value || "";
      if (!email || !password) {
        showError("Enter both your email address and password.");
        return;
      }

      const btn = $("#loginEmailBtn");
      btn.disabled = true;
      btn.textContent = "Signing In...";

      try {
        const resp = await fetch("/api/auth/sign-in/email", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data?.user) {
          showError(extractError(data, `Sign-in failed (HTTP ${resp.status}).`));
          btn.disabled = false;
          btn.textContent = "Sign In & Continue →";
          return;
        }
        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        window.location.replace(nextUrl);
      } catch (err) {
        showError(`Network error contacting /api/auth/sign-in/email: ${err?.message || "unavailable"}`);
        btn.disabled = false;
        btn.textContent = "Sign In & Continue →";
      }
    });

    // Email Sign Up
    $("#signupEmailForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      const name = ($("#signupName")?.value || "").trim();
      const email = ($("#signupEmail")?.value || "").trim();
      const password = $("#signupPassword")?.value || "";

      if (name.length < 2) {
        showError("Please enter your full name (minimum 2 characters).");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError("Please enter a valid email address.");
        return;
      }
      if (password.length < 8) {
        showError("Password must be at least 8 characters.");
        return;
      }

      const btn = $("#signupEmailBtn");
      btn.disabled = true;
      btn.textContent = "Creating Account...";

      try {
        const resp = await fetch("/api/auth/sign-up/email", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data?.user) {
          showError(extractError(data, `Account creation failed (HTTP ${resp.status}).`));
          btn.disabled = false;
          btn.textContent = "Create Account & Continue →";
          return;
        }
        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        window.location.replace(nextUrl);
      } catch (err) {
        showError(`Network error contacting /api/auth/sign-up/email: ${err?.message || "unavailable"}`);
        btn.disabled = false;
        btn.textContent = "Create Account & Continue →";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLoginPage);
  } else {
    initLoginPage();
  }
})();
