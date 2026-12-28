import type { MetadataRoute } from "next";

/** Lets phones and computers install RentSpace as an app */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RentSpace", short_name: "RentSpace",
    description: "Find rooms, apartments, houses and commercial space for rent across Ethiopia.",
    start_url: "/", scope: "/", display: "standalone",
    background_color: "#0B132B", theme_color: "#0B132B",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Search homes", url: "/properties" },
      { name: "My account", url: "/dashboard" },
    ],
  };
}
