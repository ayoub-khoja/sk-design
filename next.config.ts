import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  // Badge « N » de développement en haut à gauche : en bas, il cachait les
  // boutons flottants (WhatsApp à gauche, haut de page à droite).
  devIndicators: {
    position: "top-left",
  },
  // Développement seulement : tester depuis un téléphone sur le même Wi-Fi
  // (codes QR avec QR_BASE_URL=http://192.168.1.21:3000).
  allowedDevOrigins: ["192.168.1.21"],
  // L'ancienne page Services a été fusionnée dans Réalisations.
  async redirects() {
    return [{ source: "/services", destination: "/realisations", permanent: true }];
  },
  experimental: {
    // Envoi de plusieurs photos (15 Mo max chacune, compressées ensuite) depuis /admin
    serverActions: {
      bodySizeLimit: "60mb",
    },
    proxyClientMaxBodySize: "60mb",
  },
};

export default nextConfig;
