import type { Scape } from './scape';
import type { World } from './world';

/** Every place outdoors, by the name you use in `world.travel(name)`. Built only when somebody goes there. */
export const REGIONS = [
  { id: 'town', name: 'Phulera', about: 'The home town' },
  { id: 'city', name: 'The city', about: 'Avenue, towers, metro, market, park, sea front' },
  { id: 'junction', name: 'Railway junction', about: 'Platforms and trains that come and go' },
  { id: 'highway', name: 'Highway dhaba', about: 'Trucks, charpais, petrol pump, toll' },
  { id: 'ride-bus', name: 'Journey by bus', about: 'Rice, river, mustard, hills. It never ends' },
  { id: 'ride-train', name: 'Journey by train', about: 'The same land from the railway line' },
  { id: 'yard', name: 'Show yard', about: 'Every vehicle, prop, animal and thing, with names' },
] as const;
export type RegionId = (typeof REGIONS)[number]['id'];
type Kind = { city: typeof import('./city'); travel: typeof import('./travel') };
let kind: Kind | null = null;
/** The far places are a second download, so the town still opens fast. */
export async function ready() { if (!kind) { const [city, travel] = await Promise.all([import('./city'), import('./travel')]); kind = { city, travel }; } return kind; }
export function chartAll(world: World) {
  const make = (id: RegionId, f: (k: Kind, q: ConstructorParameters<typeof import('./city').City>[0]) => Scape) => world.chart(id, (q) => { if (!kind) throw new Error('Call ready() before travel()'); return f(kind, q); });
  make('city', (k, q) => new k.city.City(q)); make('junction', (k, q) => new k.travel.Junction(q)); make('highway', (k, q) => new k.travel.Highway(q));
  make('ride-bus', (k, q) => new k.travel.Ride(q, 'bus')); make('ride-train', (k, q) => new k.travel.Ride(q, 'train')); make('yard', (k, q) => new k.travel.Yard(q));
}
