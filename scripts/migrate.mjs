/**
 * Direct SQL Migration & Product Seed Runner for Lavanya Creation
 * Always uses DATABASE_URL_UNPOOLED (direct connection) from .env.local.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), "..");
const { Client } = pg;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[m[1]] = val;
  }
  return out;
}

function loadCatalogProducts() {
  const productsJs = fs.readFileSync(path.join(rootDir, "js", "products.js"), "utf8");
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(productsJs, sandbox);
  return Array.isArray(sandbox.window.PRODUCTS) ? sandbox.window.PRODUCTS : [];
}

async function main() {
  const env = { ...loadEnvFile(path.join(rootDir, ".env.local")), ...process.env };
  const directUrl = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;
  const pooledUrl = env.DATABASE_URL;

  if (!directUrl || !pooledUrl) {
    throw new Error("Missing DATABASE_URL / DATABASE_URL_UNPOOLED in .env.local");
  }

  const parsedDirect = new URL(directUrl);
  const parsedPooled = new URL(pooledUrl);
  console.log(`Verified .env.local: direct host=${parsedDirect.hostname}, pooled host=${parsedPooled.hostname}, db=${parsedDirect.pathname.slice(1)}`);
  if (parsedDirect.hostname.includes("-pooler")) {
    console.warn("WARNING: Migration URL contains -pooler; preferring direct non-pooled host.");
  }

  const migrationsDir = path.join(rootDir, "migrations");
  const sqlFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const products = loadCatalogProducts();

  const client = new Client({ connectionString: directUrl });
  await client.connect();

  try {
    await client.query("BEGIN");
    for (const file of sqlFiles) {
      const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      await client.query(sqlText);
      await client.query(
        `INSERT INTO public.schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
        [file]
      );
      console.log(`Applied migration: ${file}`);
    }

    for (const p of products) {
      await client.query(
        `
        INSERT INTO public.products (
          id, sku, name, pack_info, category, categories, style_tag, budget_tag,
          price, mrp, rating, reviews, in_stock, is_featured, is_add_on,
          is_mystery_box, gift_box_eligible, images, description, care_tips, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6::jsonb, $7, $8,
          $9, $10, $11, $12, $13, $14, $15,
          $16, $17, $18::jsonb, $19, $20, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          sku = EXCLUDED.sku,
          name = EXCLUDED.name,
          pack_info = EXCLUDED.pack_info,
          category = EXCLUDED.category,
          categories = EXCLUDED.categories,
          style_tag = EXCLUDED.style_tag,
          budget_tag = EXCLUDED.budget_tag,
          price = EXCLUDED.price,
          mrp = EXCLUDED.mrp,
          rating = EXCLUDED.rating,
          reviews = EXCLUDED.reviews,
          in_stock = EXCLUDED.in_stock,
          is_featured = EXCLUDED.is_featured,
          is_add_on = EXCLUDED.is_add_on,
          is_mystery_box = EXCLUDED.is_mystery_box,
          gift_box_eligible = EXCLUDED.gift_box_eligible,
          images = EXCLUDED.images,
          description = EXCLUDED.description,
          care_tips = EXCLUDED.care_tips,
          updated_at = NOW()
        `,
        [
          p.id,
          p.sku || p.id.toUpperCase(),
          p.name,
          p.packInfo || "",
          p.category,
          JSON.stringify(p.categories || [p.category]),
          p.styleTag || "",
          p.budgetTag || null,
          Math.round(Number(p.price) || 0),
          Math.round(Number(p.mrp) || 0),
          Number(p.rating) || 4.9,
          Math.round(Number(p.reviews) || 0),
          Boolean(p.inStock),
          Boolean(p.isFeatured),
          Boolean(p.isAddOn),
          Boolean(p.isMysteryBox),
          p.giftBoxEligible !== false,
          JSON.stringify(p.images || []),
          p.description || "",
          p.careTips || "",
        ]
      );
    }

    await client.query("COMMIT");

    const publicTables = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM public.products) AS products_count,
        (SELECT COUNT(*)::int FROM public.orders) AS orders_count,
        (SELECT COUNT(*)::int FROM public.order_items) AS order_items_count,
        (SELECT COUNT(*)::int FROM neon_auth."user") AS auth_users_count
    `);
    console.log("MIGRATION_SUCCESS");
    console.log("PUBLIC_TABLES:", publicTables.rows.map((r) => r.table_name).join(", "));
    console.log("ROW_COUNTS:", JSON.stringify(counts.rows[0]));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("MIGRATION_FAILED:", err.message);
  process.exit(1);
});
