import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Catalog } from '../src/core/catalog.ts';
import { ASSETS } from './runtime-node.ts';

export function loadCatalog() {
  const read = (f: string) => readFileSync(join(ASSETS, 'index', f));
  const c = new Catalog(JSON.parse(read('catalog.json').toString('utf8'))), v = read('vectors.i8');
  c.setVectors(JSON.parse(read('pictures.json').toString('utf8')), new Int8Array(v.buffer, v.byteOffset, v.length));
  return c;
}
