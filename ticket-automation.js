import { loginEintracht } from "./login-automation.js";
import { pollAvailability } from "./ticket-request.js";

(async () => {
  const { page, browser } = await loginEintracht();

  // Now you can capture the token using your getAccessToken function
  const tokens = await getTokens(page);
  console.log("Access Token:", tokens.accessToken);
  console.log("Refresh Token:", tokens.refreshToken);

  await browser.close();

  // Fetch ticket availability, etc.
  pollAvailability(tokens.accessToken);

  // Close browser when done
})();

async function getTokens(page, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Timed out waiting for access token"));
    }, timeout);

    page.on("response", async (response) => {
      const url = response.url();
      if (url.includes("/connect/token")) {
        try {
          const data = await response.json();
          clearTimeout(timer);
          resolve({
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          });
        } catch (err) {
          clearTimeout(timer);
          reject(err);
        }
      }
    });
  });
}
