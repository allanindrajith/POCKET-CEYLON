// Run from the project root to update preview paths and source attributions.
import { scenes, viewNames, orphanage } from '../src/wonders/catalog.js'
import { existsSync, writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
const paths = scenes.flatMap((o) => ['', '-v1', '-v2'].map((k) => 'wonders/' + o.id + k + '.webp'))
if (new Set(paths).size !== paths.length) throw Error('Duplicate Wonders slug')
write('src/wonders/manifest.json', paths)
if (process.argv.includes('--paths-only')) process.exit()
const data = {
  collection: 'Pocket Ceylon · Ceylon Wonders',
  reviewed: '2026-12-28',
  creator: 'Pocket Ceylon project · original procedural scenes and sound design',
  credit: '3D illustration · Ceylon Wonders / Pocket Ceylon',
  licence:
    'Original code, model geometry, procedural surfaces, animation, sound effects and renders supplied with this project. Spoken English guides include AI narration created for this project. Retain applicable code, typeface and data notices in CREDITS.md.',
  atlas: '© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',
  atlasNotes:
    'Atlas-derived names, area, district and time estimates are read from the supplied release. Map reference points can be entrances or nearby landmarks. The models and movements are artistic interpretations.',
  verification:
    'Reference links identify a location, taxon or a documented association. They do not license external assets. Coordinates are from the supplied atlas. No live exhibits, sightings, access, water levels, weather or current schedules are asserted.',
  supplemental: [
    orphanage,
    'https://www.dwc.gov.lk/',
    'https://nationalzoo.gov.lk/zoological-gardens/',
    'https://thepekoetrail.org/pekoe-stages/',
  ],
  entries: scenes.map((p) => {
    const source = p.source
    const file = p.animal ? 'animals.js' : [1, 2].includes(p.g) ? 'highlands.js' : 'land.js'
    return {
      id: p.id,
      title: p.en,
      reference: p.ref,
      source,
      scope: source.includes('openstreetmap.org')
        ? 'Local atlas reference point'
        : p.animal
          ? 'Species background'
          : p.g === 6
            ? 'Facility directory'
            : 'Site background',
      model: 'src/wonders/' + file,
      views: viewNames(p),
      previews: paths
        .filter((k) => k === 'wonders/' + p.id + '.webp' || k.startsWith('wonders/' + p.id + '-v'))
        .map((k) => {
          if (!existsSync('public/' + k)) throw Error('Missing ' + k)
          return {
            path: 'public/' + k,
            sha256: createHash('sha256')
              .update(readFileSync('public/' + k))
              .digest('hex'),
          }
        }),
    }
  }),
}
write('reports/wonders-credits.json', data)
console.log(data.entries.length, 'scenes ·', paths.length, 'local images')
