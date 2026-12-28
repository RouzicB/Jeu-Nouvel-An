import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/** Adresses de cet ordinateur sur le réseau : en développement, les téléphones du même Wi-Fi peuvent ouvrir le site */
const lanAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((net) => net.family === "IPv4" && !net.internal)
  .map((net) => net.address);

const nextConfig: NextConfig = {
  // « standalone » ne sert qu'à l'image Docker (Dockerfile) ; « npm start » et Vercel s'en passent
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  reactStrictMode: true,
  // Les images de public/scrap sont déjà à la bonne taille, en WebP
  images: { unoptimized: true },
  allowedDevOrigins: lanAddresses,
  devIndicators: false,
};

export default nextConfig;
