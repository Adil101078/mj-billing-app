import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mjjewellers.billing",
  appName: "MJ Invoice",
  // Built with `vite build --mode capacitor` (see .env.capacitor)
  webDir: "dist",
  android: {
    // Only the bundled app and our HTTPS API are loaded; never allow plain HTTP
    allowMixedContent: false,
  },
};

export default config;
