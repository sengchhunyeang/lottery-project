import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {createHash} from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';

// Dev only: serve the API (api/main.ts, the Vercel Function) from the Vite dev
// server so `npm run dev` runs the whole app, with the same /api/<path> ->
// /api/main?__path=<path> rewrite as vercel.json. Server env (DATABASE_URL,
// AWS_*) comes from .env.local into process.env; it is never bundled into the
// browser code.
function vercelApiDev(): Plugin {
  return {
    name: 'vercel-api-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const match =
          /^\/api\/(.+)$/.exec(url.pathname) ?? /^\/(sitemap\.xml|robots\.txt)$/.exec(url.pathname);
        if (!match) return next();
        url.searchParams.set('__path', match[1]);
        const file = path.resolve(__dirname, 'api', 'main.ts');
        try {
          const mod = await server.ssrLoadModule(file);
          const handler = mod[req.method ?? 'GET'];
          if (typeof handler !== 'function') {
            res.statusCode = 405;
            return res.end('Method Not Allowed');
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = chunks.length ? Buffer.concat(chunks) : undefined;
          const request = new Request(url, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
          });
          const response: Response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.ssrFixStacktrace(err as Error);
          console.error(err);
          res.statusCode = 500;
          res.end(String(err));
        }
      });
    },
  };
}

// SEO: adds the Google Search Console ownership tag when
// GOOGLE_SITE_VERIFICATION is set (the code from Search Console → Settings →
// Ownership verification → HTML tag, i.e. the content="..." value), and the
// canonical address / social image when SITE_URL is set. Both are read at
// build time, so after changing them in Vercel, redeploy.
function seoHead(env: Record<string, string>): Plugin {
  return {
    name: 'seo-head',
    transformIndexHtml() {
      const tags: {tag: string; attrs: Record<string, string>; injectTo: 'head'}[] = [];
      const verification = env.GOOGLE_SITE_VERIFICATION?.trim();
      if (verification) {
        tags.push({tag: 'meta', attrs: {name: 'google-site-verification', content: verification}, injectTo: 'head'});
      }
      const site = env.SITE_URL?.trim().replace(/\/+$/, '');
      if (site) {
        tags.push(
          {tag: 'link', attrs: {rel: 'canonical', href: `${site}/`}, injectTo: 'head'},
          {tag: 'meta', attrs: {property: 'og:url', content: `${site}/`}, injectTo: 'head'},
          {
            tag: 'meta',
            attrs: {property: 'og:image', content: `${site}/src/assets/images/hero_chap_houy_grill_1796220414067.jpg`},
            injectTo: 'head',
          }
        );
      }
      return tags;
    },
  };
}

// Build only: fills VERSION and BUILD_ASSETS in dist/sw.js (copied from
// public/sw.js) with this build's hashed JS/CSS files. Each build gets a new
// VERSION, so phones download the new files and delete the old cache.
function pwaPrecache(): Plugin {
  let assets: string[] = [];
  return {
    name: 'pwa-precache',
    apply: 'build',
    generateBundle(_options, bundle) {
      assets = Object.keys(bundle)
        .filter((file) => file !== 'index.html' && !file.endsWith('.map'))
        .map((file) => `/${file}`)
        .sort();
    },
    closeBundle(error?: Error) {
      if (error) return;
      const swFile = path.resolve(__dirname, 'dist', 'sw.js');
      if (!fs.existsSync(swFile)) return;
      const source = fs.readFileSync(swFile, 'utf8');
      const version = createHash('sha256').update(source).update(assets.join('\n')).digest('hex').slice(0, 10);
      fs.writeFileSync(
        swFile,
        source
          .replace("const VERSION = 'dev';", `const VERSION = '${version}';`)
          .replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify(assets)};`)
      );
    },
  };
}

export default defineConfig(({mode}) => {
  for (const [key, value] of Object.entries(loadEnv(mode, __dirname, ''))) {
    process.env[key] ??= value;
  }
  return {
    plugins: [
      react(),
      tailwindcss(),
      vercelApiDev(),
      seoHead(process.env as Record<string, string>),
      pwaPrecache(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // SITE_URL (canonical address, e.g. https://chaphouy.com) is public, so the
    // browser code may read it as import.meta.env.SITE_URL (src/lib/seo.ts).
    envPrefix: ['VITE_', 'SITE_URL'],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
