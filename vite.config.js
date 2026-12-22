import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";


// Keep legacy artwork in source without publishing the entire public directory.
const releaseFiles = [
  "robots.txt", "sitemap.xml",
  "resumes/Ajay_Desai_Software_Engineer.pdf",
  "resumes/Ajay_Desai_Software_Engineer_Applied_AI.pdf",
  "flight/ajay.webp", "flight/ajay-sm.webp",

  "orbit/ad.svg", "orbit/touch.png",
  "orbit/social.jpg",
  "film/publish-thumb.jpg", "film/publish.mp4", "film/publish.jpg", "film/ajay.mp4", "film/ajay.webm", "film/vertical.mp4",
  "film/poster.jpg", "film/vertical.jpg", "film/Solar.mp4", "film/Valley.mp4", "film/Solar.jpg", "film/Valley.jpg",
  ...readdirSync("public/space").filter(name => /\.(webp|avif|jpg|png|svg)$/.test(name)).map(name => "space/" + name),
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
