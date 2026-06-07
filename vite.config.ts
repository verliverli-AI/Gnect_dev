import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    reactRouter(),
    tsconfigPaths(),
  ],
  server: {
    port: 3000,
    host: true,
    allowedHosts: [
      ".cn-hongkong-vpc.fcapp.run",
      ".fcapp.run",
      "localhost",
    ],
  },
  build: {
    target: "es2022",
  },
});
