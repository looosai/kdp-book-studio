import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KDP Book Studio",
    short_name: "KDP Studio",
    description:
      "Create, pre-flight, and export Amazon KDP-ready interior PDFs, full-wrap covers, 3D mockups, and listing packets.",
    start_url: "/",
    display: "standalone",
    background_color: "#070b24",
    theme_color: "#4f46e5",
    orientation: "any",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
