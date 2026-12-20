import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { myProjects } from "./src/constants/index.js";

// Keep legacy artwork in source without publishing the entire public directory.
const releaseFiles = [
  "robots.txt", "sitemap.xml",
  "resumes/Ajay_Desai_Software_Engineer.pdf",
  "resumes/Ajay_Desai_Software_Engineer_Applied_AI.pdf",
  "flight/ajay.webp", "flight/ajay-sm.webp",
  "orbit/0.webp", "orbit/0-sm.webp", "orbit/1.webp", "orbit/1-sm.webp",
  "orbit/pilot.webp", "orbit/pilot-sm.webp", "orbit/ad.svg", "orbit/touch.png",
  "orbit/social.jpg", "orbit/contours.svg",
  "film/ajay.mp4", "film/ajay.webm", "film/vertical.mp4",
  "film/poster.jpg", "film/vertical.jpg", "film/Solar.mp4", "film/Valley.mp4",
  ...myProjects.map(({ image }) => image.slice(1)),
];

export default defineConfig({
  build: { copyPublicDir: false },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "portfolio-public-assets",
      apply: "build",
      generateBundle() {
        for (const fileName of releaseFiles) {
          this.emitFile({ type: "asset", fileName, source: readFileSync(`public/${fileName}`) });
        }
      },
    },
  ],
});
