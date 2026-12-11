import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LendLoop: borrow and lend with neighbours",
    short_name: "LendLoop",
    description: "Borrow what you need. Lend what you don't.",
    start_url: "/tools",
    display: "standalone",
    background_color: "#fbfaf7",
    theme_color: "#05603f",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
