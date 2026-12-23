import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const characterNames = [
  'hakimi',
  'maodie',
  'dagoujiao',
  'maodie-hiss',
  'hakimi-arched-hiss',
  'banana-cat',
  'banana-cat-arched-hiss',
  'dai-cat',
  'dai-cat-arched-hiss',
  'dai-cat-animation',
  'naiwa',
  'naiwa-laugh',
  'niulai',
  'niulai-charge',
  'kangaroo',
  'kangaroo-windup',
  'hakimi-animation',
  'banana-cat-animation',
  'salary-cat-animation',
  'salary-cat-arched-hiss',
] as const;

function singleHtmlPlugins(): Plugin[] {
  const characterSources = Object.fromEntries(characterNames.map(name => {
    const file = resolve(process.cwd(), 'public', 'assets', 'characters', `${name}.png`);
    return [name, `data:image/png;base64,${readFileSync(file).toString('base64')}`];
  }));

  return [{
    name: 'hakimi-embed-character-images',
    // Run before Vite compiles TypeScript and replaces import.meta.env values.
    enforce: 'pre',

    buildStart() {
      this.emitFile({ type: 'asset', fileName: 'assets/vendor/toy-sdk.js', source: readFileSync(resolve(process.cwd(), 'public/assets/vendor/toy-sdk.js')) });
    },

    transform(code, id) {
      if (id.endsWith('/src/audio.ts')) {
        for (const name of ['naiwa-laugh', 'maodie-hiss', 'niulai-charge', 'kangaroo-jump']) {
          const audio = readFileSync(resolve(process.cwd(), `public/assets/audio/${name}.wav`));
          code = code.replace(
            '`${import.meta.env.BASE_URL}assets/audio/' + name + '.wav`',
            JSON.stringify(`data:audio/wav;base64,${audio.toString('base64')}`),
          );
        }
        return code;
      }
      if (!id.endsWith('/src/sprites.ts')) return;

      // Embed the salary-cat atlas for its static first-frame fallback as well.
      code = code.replace(
        "image.src = `${import.meta.env.BASE_URL}assets/characters/${name === 'salary-cat' ? 'salary-cat-animation' : name}.png`;",
        "image.src = embeddedCharacterSources[name === 'salary-cat' ? 'salary-cat-animation' : name];",
      );
      // Other stills and animation atlases share this URL assignment.
      return `const embeddedCharacterSources: Record<string, string> = ${JSON.stringify(characterSources)};\n` + code.replaceAll(
        'image.src = `${import.meta.env.BASE_URL}assets/characters/${name}.png`;',
        'image.src = embeddedCharacterSources[name];',
      );
    },
  }, {
    name: 'hakimi-inline-bundles',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlEntry = Object.values(bundle).find(
        item => item.type === 'asset' && item.fileName === 'index.html',
      );
      if (!htmlEntry || htmlEntry.type !== 'asset') {
        throw new Error('Single-file build could not find index.html');
      }

      let html = String(htmlEntry.source);
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'chunk') {
          const script = item.code.replaceAll('</script', '<\\/script');
          html = html.replace(
            new RegExp(`<script[^>]+src=["'][^"']*${escapeRegExp(fileName)}["'][^>]*><\\/script>`),
            `<script type="module">${script}</script>`,
          );
          delete bundle[fileName];
        } else if (fileName.endsWith('.css')) {
          const css = String(item.source).replaceAll('</style', '<\\/style');
          html = html.replace(
            new RegExp(`<link[^>]+href=["'][^"']*${escapeRegExp(fileName)}["'][^>]*>`),
            `<style>${css}</style>`,
          );
          delete bundle[fileName];
        }
      }

      delete bundle['index.html'];
      htmlEntry.fileName = 'hakimi.html';
      htmlEntry.source = html;
      bundle['hakimi.html'] = htmlEntry;
    },
  }];
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
  },
  plugins: singleHtmlPlugins(),
});
