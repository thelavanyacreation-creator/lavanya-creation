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
      if (verifiedSession.user.emailVerified) {
        window.location.replace(nextUrl);
        return;
      }
    }

    // 2. Check existing active Better Auth session
    const active = verifiedSession?.user
      ? verifiedSession
      : S?.fetchAuthSession
      ? await S.fetchAuthSession()
      : { user: null };
    if (active?.user && active.user.emailVerified) {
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

    let pendingOtpEmail = "";
    let pendingOtpPassword = "";
    let pendingOtpManualEmail = false;
    let resendCooldownTimer = null;

    function showSuccess(msg) {
      const banner = $("#loginSuccessBanner");
      if (!banner) return;
      if (!msg) {
        banner.style.display = "none";
        banner.textContent = "";
        return;
      }
      banner.style.display = "block";
      banner.textContent = msg;
    }

    function setAuthCardsVisible(showForms) {
      const card = $("#loginFormCard .auth-card");
      if (!card) return;
      const gBtn = $("#googleSignInBtn");
      const divider = card.querySelector(".auth-divider");
      const tabs = card.querySelector(".auth-tabs");
      const hintRow = $("#loginVerifyHintRow");
      if (gBtn) gBtn.style.display = showForms ? "flex" : "none";
      if (divider) divider.style.display = showForms ? "flex" : "none";
      if (tabs) tabs.style.display = showForms ? "grid" : "none";
      if (hintRow) hintRow.style.display = showForms ? "block" : "none";
      if (!showForms) {
        if ($("#loginEmailForm")) $("#loginEmailForm").style.display = "none";
        if ($("#signupEmailForm")) $("#signupEmailForm").style.display = "none";
      } else {
        const activeTab = tabs?.querySelector(".auth-tab-btn.active");
        const isSignup = activeTab?.id?.toLowerCase().includes("signup");
        if ($("#loginEmailForm")) $("#loginEmailForm").style.display = isSignup ? "none" : "block";
        if ($("#signupEmailForm")) $("#signupEmailForm").style.display = isSignup ? "block" : "none";
      }
    }

    function startResendCooldown(btn, defaultLabel = "Resend OTP") {
      if (!btn) return;
      if (resendCooldownTimer) {
        clearInterval(resendCooldownTimer);
        resendCooldownTimer = null;
      }
      let secs = 30;
      btn.disabled = true;
      btn.textContent = `${defaultLabel} (${secs}s)`;
      resendCooldownTimer = setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          clearInterval(resendCooldownTimer);
          resendCooldownTimer = null;
          btn.disabled = false;
          btn.textContent = defaultLabel;
        } else {
          btn.textContent = `${defaultLabel} (${secs}s)`;
        }
      }, 1000);
    }

    function enterOtpStep({ email = "", password = "", successMsg = "", editableEmail = false, startCooldown = false }) {
      showError("");
      pendingOtpEmail = (email || "").trim().toLowerCase();
      pendingOtpPassword = password || "";
      pendingOtpManualEmail = Boolean(editableEmail);
      setAuthCardsVisible(false);

      const panel = $("#otpVerifyPanel");
      if (panel) panel.style.display = "block";

      const emailWrap = $("#otpEmailFieldWrap");
      const emailInput = $("#otpEmailInput");
      const targetText = $("#otpTargetEmailText");
      const resendBtn = $("#otpResendBtn");
      const defaultLabel = editableEmail ? "Send / Resend OTP" : "Resend OTP";

      if (emailWrap) emailWrap.style.display = editableEmail ? "block" : "none";
      if (emailInput) emailInput.value = pendingOtpEmail;
      if (targetText) targetText.textContent = pendingOtpEmail || "your registered email";
      if (resendBtn) {
        resendBtn.textContent = defaultLabel;
        resendBtn.disabled = false;
        if (startCooldown) {
          startResendCooldown(resendBtn, defaultLabel);
        }
      }
      showSuccess(successMsg);
      if ($("#otpCodeInput")) {
        $("#otpCodeInput").value = "";
        (editableEmail && !pendingOtpEmail ? emailInput : $("#otpCodeInput"))?.focus();
      }
    }

    function exitOtpStep() {
      showError("");
      showSuccess("");
      if (resendCooldownTimer) {
        clearInterval(resendCooldownTimer);
        resendCooldownTimer = null;
      }
      pendingOtpEmail = "";
      pendingOtpPassword = "";
      pendingOtpManualEmail = false;
      if ($("#otpVerifyPanel")) $("#otpVerifyPanel").style.display = "none";
      setAuthCardsVisible(true);
    }

    $("#openOtpVerifyBtn")?.addEventListener("click", () => {
      const prefill = ($("#loginEmail")?.value || $("#signupEmail")?.value || "").trim().toLowerCase();
      enterOtpStep({
        email: prefill,
        editableEmail: true,
        successMsg: prefill
          ? `Click "Send / Resend OTP" to receive a 6-digit OTP at ${prefill}, or enter a code you already received.`
          : 'Enter your account email and click "Send / Resend OTP" to receive a 6-digit Neon verification OTP.',
      });
    });

    $("#otpBackBtn")?.addEventListener("click", exitOtpStep);

    $("#otpResendBtn")?.addEventListener("click", async () => {
      showError("");
      showSuccess("");
      const email = (pendingOtpManualEmail
        ? $("#otpEmailInput")?.value || ""
        : pendingOtpEmail).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError("Please enter a valid account email address first.");
        return;
      }
      pendingOtpEmail = email;
      if ($("#otpTargetEmailText")) $("#otpTargetEmailText").textContent = email;

      const btn = $("#otpResendBtn");
      const defaultLabel = pendingOtpManualEmail ? "Send / Resend OTP" : "Resend OTP";
      btn.disabled = true;
      btn.textContent = "Sending OTP...";

      const res = await S.authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });
      if (res.error) {
        showError(res.error.message);
        btn.disabled = false;
        btn.textContent = defaultLabel;
        return;
      }
      showSuccess(`6-digit verification code sent to ${email}. Check Inbox & Spam (expires in 5 minutes).`);
      startResendCooldown(btn, defaultLabel);
    });

    $("#otpVerifyForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      showSuccess("");

      const email = (pendingOtpManualEmail ? $("#otpEmailInput")?.value : pendingOtpEmail || "").trim();
      const otp = ($("#otpCodeInput")?.value || "").replace(/\s+/g, "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError("Please enter a valid email address.");
        return;
      }
      if (!/^\d{4,8}$/.test(otp)) {
        showError("Enter the numeric verification code from your email (6 digits).");
        return;
      }

      const btn = $("#otpVerifySubmitBtn");
      btn.disabled = true;
      btn.textContent = "Verifying Code...";

      const res = await S.authClient.emailOtp.verifyEmail({ email, otp });
      if (res.error) {
        showError(res.error.message);
        btn.disabled = false;
        btn.textContent = "Verify Code & Continue →";
        return;
      }

      let sess = res.data?.token ? res.data : await S.fetchAuthSession();
      if (!sess?.user && pendingOtpPassword) {
        const signInRes = await S.authClient.signIn.email({ email, password: pendingOtpPassword });
        if (signInRes.data?.user) {
          sess = signInRes.data;
        } else if (signInRes.error) {
          showError(signInRes.error.message);
          btn.disabled = false;
          btn.textContent = "Verify Code & Continue →";
          return;
        }
      }

      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      if (sess?.user) {
        if (S?.showToast) S.showToast("Email verified! Welcome to Lavanya Creation.");
        window.location.replace(nextUrl);
        return;
      }

      exitOtpStep();
      showSuccess("");
      if (S?.showToast) S.showToast("Email verified! Please sign in to continue.");
      const tabFirst = document.querySelector("#loginFormCard .auth-tabs .auth-tab-btn");
      tabFirst?.click();
      if ($("#loginEmail")) $("#loginEmail").value = email;
      btn.disabled = false;
      btn.textContent = "Verify Code & Continue →";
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

      const res = await S.authClient.signIn.email({ email, password });
      if (res.error) {
        if (res.error.code === "EMAIL_NOT_VERIFIED" || res.status === 403) {
          const otpRes = await S.authClient.emailOtp.sendVerificationOtp({
            email,
            type: "email-verification",
          });
          btn.disabled = false;
          btn.textContent = "Sign In & Continue →";
          enterOtpStep({
            email,
            password,
            editableEmail: false,
            startCooldown: !otpRes.error,
            successMsg: otpRes.error
              ? ""
              : `Your email must be verified first. A 6-digit OTP was sent to ${email}.`,
          });
          if (otpRes.error) {
            showError(`${res.error.message} (${otpRes.error.message})`);
          }
          return;
        }
        showError(res.error.message);
        btn.disabled = false;
        btn.textContent = "Sign In & Continue →";
        return;
      }

      if (!res.data?.user) {
        showError("Sign-in succeeded without returning a user profile. Please try again.");
        btn.disabled = false;
        btn.textContent = "Sign In & Continue →";
        return;
      }

      if (!res.data.user.emailVerified) {
        const otpRes = await S.authClient.emailOtp.sendVerificationOtp({
          email,
          type: "email-verification",
        });
        btn.disabled = false;
        btn.textContent = "Sign In & Continue →";
        enterOtpStep({
          email,
          password,
          editableEmail: false,
          startCooldown: !otpRes.error,
          successMsg: otpRes.error
            ? ""
            : `Please verify your email to unlock checkout. A 6-digit OTP was sent to ${email}.`,
        });
        if (otpRes.error) showError(otpRes.error.message);
        return;
      }

      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      window.location.replace(nextUrl);
    });

    // Unverified existing session redirected back from checkout
    if (active?.user && !active.user.emailVerified) {
      const targetEmail = String(active.user.email || "").trim().toLowerCase();
      if (params.get("verify") === "email" && targetEmail) {
        const otpRes = await S.authClient.emailOtp.sendVerificationOtp({
          email: targetEmail,
          type: "email-verification",
        });
        enterOtpStep({
          email: targetEmail,
          editableEmail: false,
          startCooldown: !otpRes.error,
          successMsg: otpRes.error
            ? ""
            : `A 6-digit OTP was sent to ${targetEmail}. Verify below to continue to checkout.`,
        });
        if (otpRes.error) showError(otpRes.error.message);
      } else {
        enterOtpStep({
          email: targetEmail,
          editableEmail: false,
          successMsg: `Enter the 6-digit verification code sent to ${targetEmail}, or click Resend OTP.`,
        });
      }
    }

    // Email Sign Up
    $("#signupEmailForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showError("");
      const name = ($("#signupName")?.value || "").trim();
      const email = ($("#signupEmail")?.value || "").trim().toLowerCase();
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

      const res = await S.authClient.signUp.email({ name, email, password });
      if (res.error) {
        showError(res.error.message);
        btn.disabled = false;
        btn.textContent = "Create Account & Continue →";
        return;
      }
      if (!res.data?.user) {
        showError("Account creation did not return a user record. Please try again.");
        btn.disabled = false;
        btn.textContent = "Create Account & Continue →";
        return;
      }

      const needsVerification = !Boolean(res.data.user.emailVerified) || !res.data.token;
      if (needsVerification) {
        btn.disabled = false;
        btn.textContent = "Create Account & Continue →";
        enterOtpStep({
          email,
          password,
          editableEmail: false,
          startCooldown: true,
          successMsg: `Account created! Enter the 6-digit OTP sent to ${email} to verify your email and continue to checkout.`,
        });
        return;
      }

      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      window.location.replace(nextUrl);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLoginPage);
  } else {
    initLoginPage();
  }
})();
