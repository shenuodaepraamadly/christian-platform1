/**
 * Auth hardening regression checks (run: node scripts/auth-hardening-check.mjs)
 */
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env.local");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => {
      const idx = line.indexOf("=");
      return [line.slice(0, idx), line.slice(idx + 1)];
    })
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const projectRef = new URL(url).hostname.split(".")[0];
const authCookie = `sb-${projectRef}-auth-token`;

const cookiePattern = /^sb-[a-z0-9-]+-auth-token(?:\.\d+|-code-verifier)?$/i;

const cookieCases = [
  [authCookie, true],
  [`${authCookie}.0`, true],
  [`${authCookie}-code-verifier`, true],
  ["sb-auth-token", false],
  ["sb-other-ref-auth-token", true],
  ["session", false],
];

// Must stay in sync with src/middleware.ts config.matcher
const middlewareMatcher =
  /^\/((?!_next|favicon\.ico|images\/|api\/|\.well-known|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|otf|eot|css|js|map|avif|txt|xml)$).*)$/;

const pathCases = [
  ["/_next/static/chunks/main.js", false],
  ["/_next/image", false],
  ["/favicon.ico", false],
  ["/images/logo.png", false],
  ["/api/health", false],
  ["/.well-known/appspecific/com.chrome.devtools.json", false],
  ["/window.svg", false],
  ["/file.woff2", false],
  ["/home", true],
  ["/login", true],
  ["/auth/callback", true],
];

function pathMatchesMiddleware(pathname) {
  return middlewareMatcher.test(pathname);
}

let passed = 0;
let failed = 0;

console.log("=== Cookie pattern ===");
for (const [name, expected] of cookieCases) {
  const ok = cookiePattern.test(name) === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  ok ? passed++ : failed++;
}

console.log("\n=== Middleware matcher (regex parity with middleware.ts) ===");
for (const [path, expected] of pathCases) {
  const runs = pathMatchesMiddleware(path);
  const ok = runs === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${path} → middleware ${runs ? "runs" : "skipped"}`);
  ok ? passed++ : failed++;
}

console.log(`\nTotal: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
