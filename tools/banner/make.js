// Genera img/banner-es.jpg e img/banner-en.jpg (1200 × 630) desde banner.html, con la foto img/anait-895.webp.
// Uso: node tools/banner/make.js   (necesita Playwright con Chromium instalado)
const path = require("path");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const lang of ["es", "en"]) {
    await page.goto(`file://${path.join(__dirname, "banner.html")}?lang=${lang}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(() => document.fonts.check('400 66px "Onest"')))) throw new Error("No cargó la fuente Onest");
    const out = path.join(__dirname, "../../img", `banner-${lang}.jpg`);
    await page.screenshot({ path: out, type: "jpeg", quality: 85 });
    console.info(`Generado: ${path.relative(process.cwd(), out)}`);
  }
  await browser.close();
})();
