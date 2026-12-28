import { settings } from "./verification/evidence.mjs";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./verification",
  testMatch: ["ribbon.visual.spec.mjs", "xlsx-scroll.spec.mjs", "ooxml-open.spec.mjs", "engine-performance.spec.mjs", "document-properties.spec.mjs", "recovery.spec.mjs", "conflict.spec.mjs", "collaboration.spec.mjs", "session.spec.mjs", "input-safety.spec.mjs", "file-library.spec.mjs", "document-search.spec.mjs", "version-history.spec.mjs", "template-binding.spec.mjs", "command-routing.spec.mjs", "accessibility.spec.mjs", "pdf-output.spec.mjs"],
  reporter: [["list"], ["./verification/failure-reporter.mjs"]],
  workers: 1,
  timeout: 60000,
  expect: { timeout: 20000, toHaveScreenshot: { maxDiffPixelRatio: settings.pixelRatio, animations: "disabled" } },
  snapshotPathTemplate: "{testDir}/ribbon-snapshots/{projectName}/{arg}{ext}",
  use: { channel: "msedge", locale: settings.locale, timezoneId: settings.timezoneId, screenshot: "only-on-failure", viewport: { width: 1440, height: 900 } },
  projects: ["demo", "desktop"].map((name,i) => ({
    name, use: { baseURL: "http://127.0.0.1:" + (4581+i) }
  })),
  webServer: ["demo", "desktop"].map((name,i) => ({
    command: "npx vite preview --config vite." + name + ".config.ts --host 127.0.0.1 --strictPort --port " + (4581+i),
    port: 4581+i,
  })),
});
