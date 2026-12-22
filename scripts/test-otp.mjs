import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

function loadEnvFile(fileName) {
  const fullPath = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(fullPath)) return;
  const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".dev.vars");
loadEnvFile(".env");

const DATABASE_URL = process.env.DATABASE_URL;
const AUTH_URL = (process.env.NEON_AUTH_BASE_URL || "").replace(/\/$/, "");

if (!DATABASE_URL || !AUTH_URL) {
  console.error("Missing DATABASE_URL or NEON_AUTH_BASE_URL in local env files.");
  process.exit(1);
}

const sql = neon(DATABASE_URL);
const testEmail = process.env.TEST_OTP_EMAIL || `otp-diag-${Date.now()}@example.com`;
const isSynthetic = !process.env.TEST_OTP_EMAIL;

async function main() {
  const report = {
    testEmail,
    signupStatus: null,
    signupError: null,
    userCreated: false,
    emailVerified: null,
    verificationRowsAfterSignup: 0,
    resendStatus: null,
    resendError: null,
    verificationRowsAfterResend: 0,
    cleanedUp: false,
  };

  try {
    const signUpRes = await fetch(`${AUTH_URL}/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://lavanyacreations.in",
      },
      body: JSON.stringify({
        name: "OTP Diagnostic User",
        email: testEmail,
        password: `LavanyaTest#${Date.now()}`,
      }),
    });

    report.signupStatus = signUpRes.status;
    const signUpBody = await signUpRes.json().catch(() => ({}));
    if (!signUpRes.ok) {
      report.signupError = signUpBody?.message || signUpBody?.error || signUpRes.statusText;
    }

    const users = await sql`
      SELECT id, email, "emailVerified"
      FROM neon_auth."user"
      WHERE email = ${testEmail}
    `;

    if (users.length > 0) {
      report.userCreated = true;
      report.emailVerified = users[0].emailVerified;
    }

    const verificationsAfterSignup = await sql`
      SELECT id, identifier, "expiresAt"
      FROM neon_auth.verification
      WHERE identifier ILIKE ${`%${testEmail}%`}
    `;
    report.verificationRowsAfterSignup = verificationsAfterSignup.length;

    const resendRes = await fetch(`${AUTH_URL}/email-otp/send-verification-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://lavanyacreations.in",
      },
      body: JSON.stringify({
        email: testEmail,
        type: "email-verification",
      }),
    });

    report.resendStatus = resendRes.status;
    const resendBody = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      report.resendError = resendBody?.message || resendBody?.error || resendRes.statusText;
    }

    const verificationsAfterResend = await sql`
      SELECT id, identifier, "expiresAt"
      FROM neon_auth.verification
      WHERE identifier ILIKE ${`%${testEmail}%`}
    `;
    report.verificationRowsAfterResend = verificationsAfterResend.length;
  } finally {
    if (isSynthetic) {
      const targetUsers = await sql`
        SELECT id FROM neon_auth."user" WHERE email = ${testEmail}
      `;
      if (targetUsers.length > 0) {
        const userId = targetUsers[0].id;
        await sql`DELETE FROM neon_auth.session WHERE "userId" = ${userId}`;
        await sql`DELETE FROM neon_auth.account WHERE "userId" = ${userId}`;
        await sql`DELETE FROM neon_auth."user" WHERE id = ${userId}`;
      }
      await sql`DELETE FROM neon_auth.verification WHERE identifier ILIKE ${`%${testEmail}%`}`;
      report.cleanedUp = true;
    }
  }

  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error("Diagnostic failed:", err.message);
  process.exit(1);
});
