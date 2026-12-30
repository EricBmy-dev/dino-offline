import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { Plugin } from 'vite';

// Only read by social networks and app stores, useless without a connection
const NOT_CACHED = ['og.png'];

/** Writes `sw.js` next to the built game, with the list of files to keep offline. */
export function serviceWorker(): Plugin {
  let outDir = '';
  return {
    name: 'dino-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(join(import.meta.dirname, 'service-worker.js'), 'utf8');
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).split(sep).join('/'))
        .filter((file) => file !== 'sw.js' && !NOT_CACHED.includes(file))
        .sort();

      // Any change in any file makes a new version
      const hash = createHash('sha256').update(template);
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));

      const urls = files.map((file) => (file === 'index.html' ? './' : file));
      writeFileSync(
        join(outDir, 'sw.js'),
        template
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace('__FILES__', JSON.stringify(urls))
      );
    },
  };
}
