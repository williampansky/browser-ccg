const withSvgr = require('next-svgr');
const { version } = require('./package.json');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // A second dev server (e.g. for browser checks while the author playtests on
  // 3000) sets NEXT_DIST_DIR so the two do not share `.next`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  productionBrowserSourceMaps: true,
  reactStrictMode: true,
  // The version shown in the UI (`VersionLabel`), read from package.json.
  env: { NEXT_PUBLIC_APP_VERSION: version },
};

module.exports = withSvgr(nextConfig);
