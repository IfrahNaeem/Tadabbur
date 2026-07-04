import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const envPath = resolve(root, ".env.local");

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const env = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

function projectRefFromUrl(url) {
  try {
    return new URL(url).hostname.split(".")[0];
  } catch {
    return null;
  }
}

async function applyViaManagementApi({ token, projectRef, sql, name }) {
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${projectRef}/database/migrations`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, query: sql }),
    }
  );

  const body = await res.text();
  if (!res.ok) {
    throw new Error(`Migration "${name}" failed (${res.status}): ${body}`);
  }
  console.log(`Applied migration: ${name}`);
}

async function main() {
  const env = { ...process.env, ...loadEnvFile(envPath) };
  const projectRef =
    env.SUPABASE_PROJECT_REF ??
    projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const token = env.SUPABASE_ACCESS_TOKEN;

  if (!projectRef) {
    console.error("Could not determine Supabase project ref from .env.local");
    process.exit(1);
  }

  const setupPath = resolve(root, "supabase", "full_setup.sql");
  const sql = readFileSync(setupPath, "utf8");

  if (!token) {
    console.error(`
Missing SUPABASE_ACCESS_TOKEN in .env.local

Quick fix (no token needed):
1. Open https://supabase.com/dashboard/project/${projectRef}/sql/new
2. Paste the contents of supabase/full_setup.sql
3. Click Run

Automated fix:
1. Create a token at https://supabase.com/dashboard/account/tokens
2. Add to .env.local: SUPABASE_ACCESS_TOKEN=your_token
3. Run: npm run db:setup
`);
    process.exit(1);
  }

  console.log(`Applying schema to project ${projectRef}...`);
  await applyViaManagementApi({
    token,
    projectRef,
    sql,
    name: "quran_tadabbur_full_setup",
  });
  console.log("Database setup complete.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
