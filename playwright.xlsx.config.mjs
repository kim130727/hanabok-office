import config from "./playwright.ribbon.config.mjs";

export default {...config, testDir:"./verification/xlsx", testMatch:"*.spec.mjs"};
