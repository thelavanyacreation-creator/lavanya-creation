/**
 * Lavanya Creation — Customer Account Controller (js/account.js)
 * Directly calls Cloudflare Worker API (/api/auth/* & /api/orders) backed by Neon Auth & Neon Postgres.
 * Zero localStorage fallback for authentication or orders.
 */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const S = window.LavanyaStore;

  let currentSignedInUser = null;
  let acctPendingEmail = "";
  let acctPendingPassword = "";
  let acctPendingManualEmail = false;
  let acctResendTimer = null;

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

  function showAuthSuccess(msg) {
    const box = $("#authApiSuccessBanner");
    if (!box) return;
    if (!msg) {
      box.style.display = "none";
      box.textContent = "";
      return;
    }
    box.style.display = "block";
    box.textContent = msg;
  }

  function showDashBanner(id, msg) {
    const box = $(id);
    if (!box) return;
    if (!msg) {
      box.style.display = "none";
      box.textContent = "";
      return;
    }
    box.style.display = "block";
    box.textContent = msg;
  }

  function setAcctFormsVisible(showForms) {
    const card = $("#authFormsShell .auth-card");
    const gBtn = $("#accountGoogleSignInBtn");
    const divider = card?.querySelector(".auth-divider");
    const tabs = card?.querySelector(".auth-tabs");
    const hint = $("#acctVerifyHintRow");
    if (gBtn) gBtn.style.display = showForms ? "flex" : "none";
    if (divider) divider.style.display = showForms ? "flex" : "none";
    if (tabs) tabs.style.display = showForms ? "grid" : "none";
    if (hint) hint.style.display = showForms ? "block" : "none";
    if (!showForms) {
      if ($("#signInForm")) $("#signInForm").style.display = "none";
      if ($("#signUpForm")) $("#signUpForm").style.display = "none";
    } else {
      const isSignUp = $("#tabSignUpBtn")?.classList.contains("active");
      if ($("#signInForm")) $("#signInForm").style.display = isSignUp ? "none" : "block";
      if ($("#signUpForm")) $("#signUpForm").style.display = isSignUp ? "block" : "none";
    }
  }

  function startAcctCooldown(btn, defaultLabel = "Resend OTP") {
    if (!btn) return;
    if (acctResendTimer) {
      clearInterval(acctResendTimer);
      acctResendTimer = null;
    }
    let secs = 30;
    btn.disabled = true;
    btn.textContent = `${defaultLabel} (${secs}s)`;
    acctResendTimer = setInterval(() => {
      secs -= 1;
      if (secs <= 0) {
        clearInterval(acctResendTimer);
        acctResendTimer = null;
        btn.disabled = false;
        btn.textContent = defaultLabel;
      } else {
        btn.textContent = `${defaultLabel} (${secs}s)`;
      }
    }, 1000);
  }

  function enterAcctOtpStep({ email = "", password = "", successMsg = "", editableEmail = false, startCooldown = false }) {
    showAuthError("");
    acctPendingEmail = (email || "").trim().toLowerCase();
    acctPendingPassword = password || "";
    acctPendingManualEmail = Boolean(editableEmail);
    setAcctFormsVisible(false);

    if ($("#acctOtpVerifyPanel")) $("#acctOtpVerifyPanel").style.display = "block";
    if ($("#acctOtpEmailFieldWrap")) $("#acctOtpEmailFieldWrap").style.display = editableEmail ? "block" : "none";
    if ($("#acctOtpEmailInput")) $("#acctOtpEmailInput").value = acctPendingEmail;
    if ($("#acctOtpTargetEmailText")) $("#acctOtpTargetEmailText").textContent = acctPendingEmail || "your registered email";
    const resendBtn = $("#acctOtpResendBtn");
    const defaultLabel = editableEmail ? "Send / Resend OTP" : "Resend OTP";
    if (resendBtn) {
      resendBtn.textContent = defaultLabel;
      resendBtn.disabled = false;
      if (startCooldown) startAcctCooldown(resendBtn, defaultLabel);
    }
    showAuthSuccess(successMsg);
    if ($("#acctOtpCodeInput")) {
      $("#acctOtpCodeInput").value = "";
      (editableEmail && !acctPendingEmail ? $("#acctOtpEmailInput") : $("#acctOtpCodeInput"))?.focus();
    }
  }

  function exitAcctOtpStep() {
    showAuthError("");
    showAuthSuccess("");
    if (acctResendTimer) {
      clearInterval(acctResendTimer);
      acctResendTimer = null;
    }
    acctPendingEmail = "";
    acctPendingPassword = "";
    acctPendingManualEmail = false;
    if ($("#acctOtpVerifyPanel")) $("#acctOtpVerifyPanel").style.display = "none";
    setAcctFormsVisible(true);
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
    currentSignedInUser = user;
    $("#authLoadingCard").style.display = "none";
    $("#authFormsShell").style.display = "none";
    $("#accountDashboardShell").style.display = "grid";

    $("#profileNameHeading").textContent = `Welcome, ${user.name || "Guest"}`;
    $("#profileEmailText").textContent = `${user.email || ""} • Account ID: ${user.id || ""}`;

    const isVerified = Boolean(user.emailVerified);
    const pillWrap = $("#profileEmailStatusPill");
    if (pillWrap) {
      pillWrap.innerHTML = isVerified
        ? '<span class="email-verify-pill verified">✓ Email Address Verified</span>'
        : '<span class="email-verify-pill unverified">! Email Not Verified Yet</span>';
    }
    const dashVerifyBox = $("#dashEmailVerifyBox");
    if (dashVerifyBox) {
      dashVerifyBox.style.display = isVerified ? "none" : "block";
      if ($("#dashVerifyEmailLabel")) $("#dashVerifyEmailLabel").textContent = user.email || "";
      showDashBanner("#dashVerifyErrorBanner", "");
      showDashBanner("#dashVerifySuccessBanner", "");
    }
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

    $("#tabSignInBtn")?.addEventListener("click", () => {
      exitAcctOtpStep();
      setActiveTab("signin");
    });
    $("#tabSignUpBtn")?.addEventListener("click", () => {
      exitAcctOtpStep();
      setActiveTab("signup");
    });

    $("#acctOpenOtpVerifyBtn")?.addEventListener("click", () => {
      const prefill = ($("#signInEmail")?.value || $("#signUpEmail")?.value || "").trim().toLowerCase();
      enterAcctOtpStep({
        email: prefill,
        editableEmail: true,
        successMsg: prefill
          ? `Click "Send / Resend OTP" to receive a 6-digit OTP at ${prefill}, or enter a code you already received.`
          : 'Enter your account email and click "Send / Resend OTP" to receive a 6-digit Neon verification OTP.',
      });
    });

    $("#acctOtpBackBtn")?.addEventListener("click", exitAcctOtpStep);

    $("#acctOtpResendBtn")?.addEventListener("click", async () => {
      showAuthError("");
      showAuthSuccess("");
      const email = (acctPendingManualEmail
        ? $("#acctOtpEmailInput")?.value || ""
        : acctPendingEmail).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAuthError("Please enter a valid account email address first.");
        return;
      }
      acctPendingEmail = email;
      if ($("#acctOtpTargetEmailText")) $("#acctOtpTargetEmailText").textContent = email;

      const btn = $("#acctOtpResendBtn");
      const defaultLabel = acctPendingManualEmail ? "Send / Resend OTP" : "Resend OTP";
      btn.disabled = true;
      btn.textContent = "Sending OTP...";

      const res = await S.authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });
      if (res.error) {
        showAuthError(res.error.message);
        btn.disabled = false;
        btn.textContent = defaultLabel;
        return;
      }
      showAuthSuccess(`6-digit verification code sent to ${email}. Check Inbox & Spam (expires in 5 minutes).`);
      startAcctCooldown(btn, defaultLabel);
    });

    $("#acctOtpVerifyForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      showAuthError("");
      showAuthSuccess("");
      const email = (acctPendingManualEmail ? $("#acctOtpEmailInput")?.value : acctPendingEmail || "").trim();
      const otp = ($("#acctOtpCodeInput")?.value || "").replace(/\s+/g, "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAuthError("Please enter a valid email address.");
        return;
      }
      if (!/^\d{4,8}$/.test(otp)) {
        showAuthError("Enter the numeric 6-digit verification code from your email.");
        return;
      }

      const btn = $("#acctOtpVerifySubmitBtn");
      btn.disabled = true;
      btn.textContent = "Verifying Code...";

      const res = await S.authClient.emailOtp.verifyEmail({ email, otp });
      if (res.error) {
        showAuthError(res.error.message);
        btn.disabled = false;
        btn.textContent = "Verify Code & Sign In →";
        return;
      }

      let sess = res.data?.token ? res.data : await S.fetchAuthSession();
      if (!sess?.user && acctPendingPassword) {
        const signInRes = await S.authClient.signIn.email({ email, password: acctPendingPassword });
        if (signInRes.data?.user) {
          sess = signInRes.data;
        } else if (signInRes.error) {
          showAuthError(signInRes.error.message);
          btn.disabled = false;
          btn.textContent = "Verify Code & Sign In →";
          return;
        }
      }

      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      if (sess?.user) {
        if (S?.showToast) S.showToast("Email verified! Signed in.");
        exitAcctOtpStep();
        if (!redirectIfRequested()) renderSignedIn(sess.user);
      } else {
        exitAcctOtpStep();
        setActiveTab("signin");
        if ($("#signInEmail")) $("#signInEmail").value = email;
        showAuthError("");
        if (S?.showToast) S.showToast("Email verified! Please sign in now.");
      }
      btn.disabled = false;
      btn.textContent = "Verify Code & Sign In →";
    });

    async function sendDashboardOtp(triggerBtn) {
      if (!currentSignedInUser?.email) return;
      showDashBanner("#dashVerifyErrorBanner", "");
      showDashBanner("#dashVerifySuccessBanner", "");
      const defaultLabel = triggerBtn?.id === "dashResendOtpBtn" ? "Resend OTP" : "Send Verification Code";
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Sending Code...";

      const res = await S.authClient.emailOtp.sendVerificationOtp({
        email: currentSignedInUser.email,
        type: "email-verification",
      });
      if (res.error) {
        showDashBanner("#dashVerifyErrorBanner", res.error.message);
        triggerBtn.disabled = false;
        triggerBtn.textContent = defaultLabel;
        return;
      }

      if ($("#dashVerifyOtpForm")) $("#dashVerifyOtpForm").style.display = "block";
      showDashBanner(
        "#dashVerifySuccessBanner",
        `6-digit verification code sent to ${currentSignedInUser.email}. Check Inbox & Spam (expires in 5 minutes).`
      );
      startAcctCooldown(triggerBtn, defaultLabel);
      $("#dashOtpCodeInput")?.focus();
    }

    $("#dashSendOtpBtn")?.addEventListener("click", (e) => sendDashboardOtp(e.currentTarget));
    $("#dashResendOtpBtn")?.addEventListener("click", (e) => sendDashboardOtp(e.currentTarget));

    $("#dashVerifyOtpForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentSignedInUser?.email) return;
      showDashBanner("#dashVerifyErrorBanner", "");
      showDashBanner("#dashVerifySuccessBanner", "");
      const otp = ($("#dashOtpCodeInput")?.value || "").replace(/\s+/g, "");
      if (!/^\d{4,8}$/.test(otp)) {
        showDashBanner("#dashVerifyErrorBanner", "Enter the numeric 6-digit verification code from your email.");
        return;
      }

      const btn = $("#dashVerifyOtpSubmitBtn");
      btn.disabled = true;
      btn.textContent = "Verifying...";

      const res = await S.authClient.emailOtp.verifyEmail({
        email: currentSignedInUser.email,
        otp,
      });
      btn.disabled = false;
      btn.textContent = "Verify Code →";

      if (res.error) {
        showDashBanner("#dashVerifyErrorBanner", res.error.message);
        return;
      }

      currentSignedInUser = res.data?.user || { ...currentSignedInUser, emailVerified: true };
      if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
      if (S?.showToast) S.showToast("Email address verified!");
      renderSignedIn(currentSignedInUser);
    });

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
        const res = await S.authClient.signIn.email({ email, password });
        if (res.error) {
          if (res.error.code === "EMAIL_NOT_VERIFIED" || res.status === 403) {
            const otpRes = await S.authClient.emailOtp.sendVerificationOtp({
              email,
              type: "email-verification",
            });
            enterAcctOtpStep({
              email,
              password,
              editableEmail: false,
              successMsg: otpRes.error
                ? ""
                : `Your email must be verified first. A 6-digit code was sent to ${email}.`,
            });
            if (otpRes.error) {
              showAuthError(`${res.error.message} (${otpRes.error.message})`);
            }
            return;
          }
          showAuthError(res.error.message);
          return;
        }

        if (!res.data?.user) {
          showAuthError("Sign-in response missing user record.");
          return;
        }

        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        if (S?.showToast) S.showToast(`Signed in as ${res.data.user.name || res.data.user.email}`);
        if (!redirectIfRequested()) {
          renderSignedIn(res.data.user);
        }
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
        const res = await S.authClient.signUp.email({ name, email, password });
        if (res.error) {
          showAuthError(res.error.message);
          return;
        }
        if (!res.data?.user) {
          showAuthError("Signup response missing user record.");
          return;
        }

        if (!res.data.user.emailVerified || !res.data.token) {
          enterAcctOtpStep({
            email: email.toLowerCase(),
            password,
            editableEmail: false,
            startCooldown: true,
            successMsg: `Account created! Enter the 6-digit OTP sent to ${email.toLowerCase()} to verify and continue.`,
          });
          return;
        }

        if (S?.syncAuthHeaderUI) await S.syncAuthHeaderUI();
        if (S?.showToast) S.showToast(`Welcome, ${res.data.user.name || res.data.user.email}! Account created.`);
        if (!redirectIfRequested()) {
          renderSignedIn(res.data.user);
        }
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
