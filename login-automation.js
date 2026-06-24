import "dotenv/config";
import { chromium } from "playwright";

export async function loginEintracht() {
  const browser = await chromium.launch({ headless: true }); // set to true when stable
  const page = await browser.newPage();

  // 1️⃣ Navigate to login page
  await page.goto("https://stores.eintracht.de/", {
    waitUntil: "domcontentloaded",
  });

  // Handle cookie consent if it appears
  try {
    const cookieButton = await page.waitForSelector(
      'button:has-text("Allen zustimmen")',
      { timeout: 5000 }
    );
    if (cookieButton) {
      await cookieButton.click();
      await page.waitForTimeout(500); // give time for banner to disappear
    }
  } catch {}

  // Click initial Login button if present
  try {
    const initialLoginButton = await page.waitForSelector(
      'button:has-text("Login")',
      { timeout: 5000 }
    );
    if (initialLoginButton) {
      await initialLoginButton.click();
      await page.waitForSelector("#Username", { timeout: 5000 });
    } else {
      console.log(
        "Initial Login button not found — maybe already on login form"
      );
    }
  } catch {}

  // 2️⃣ Fill in credentials
  await page.fill("#Username", process.env.EINTRACHT_EMAIL);
  await page.fill("#Password", process.env.EINTRACHT_PASSWORD);

  // 3️⃣ Click "Anmelden"
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle" }),
    page.click("button[type=submit]"),
  ]);

  console.log("Login flow completed. Page is ready.");

  page.reload();

  // Return both page and browser for further actions
  return { page, browser };
}
