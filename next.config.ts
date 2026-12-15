import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `use cache` + cacheTag for curated/static reads (architecture §8).
  cacheComponents: true,
  images: {
    // CommunityDragon icons, pinned to a game-data version directory (src/lib/static/cdragon.ts),
    // and Riot Data Dragon icons for a set loaded from MetaTFT (src/lib/static/metatft-static.ts).
    remotePatterns: [
      { protocol: "https", hostname: "raw.communitydragon.org", pathname: "/*/game/assets/**", search: "" },
      { protocol: "https", hostname: "ddragon.leagueoflegends.com", pathname: "/cdn/*/img/**", search: "" },
    ],
    // A pinned URL's content never changes, so keep optimized copies for 31 days.
    minimumCacheTTL: 2_678_400,
  },
};

export default nextConfig;
