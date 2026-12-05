import type { Bbox, SourceSetting } from './types'

export type Zone = [number, number, number, number]

export const mapZone = (bbox: Bbox): Zone => [bbox.lonMin, bbox.latMin, bbox.lonMax, bbox.latMax]

export const longitudeWidth = (west: number, east: number) => east - west + (east < west ? 360 : 0)

export function validZone(value: unknown): value is Zone {
  return Array.isArray(value) && value.length === 4 && value.every(Number.isFinite) &&
    value[0] >= -180 && value[0] <= 180 && value[2] >= -180 && value[2] <= 180 &&
    value[1] >= -90 && value[3] <= 90 && value[1] < value[3] && longitudeWidth(value[0], value[2]) > 0
}

function longitudeIntervals([west, , east]: Zone): [number, number][] {
  return west <= east ? [[west, east]] : [[-180, east], [west, 180]]
}

export function overlap(requested: Zone, coverage: Zone): Zone[] {
  const south = Math.max(requested[1], coverage[1]), north = Math.min(requested[3], coverage[3])
  if (south >= north) return []
  const areas: Zone[] = []
  for (const [reqWest, reqEast] of longitudeIntervals(requested)) {
    for (const [srcWest, srcEast] of longitudeIntervals(coverage)) {
      const west = Math.max(reqWest, srcWest), east = Math.min(reqEast, srcEast)
      if (west < east) areas.push([west, south, east, north])
    }
  }
  const first = areas[0], last = areas[areas.length - 1]
  // The two intervals touching opposite sides of 180° form one continuous area.
  if (areas.length > 1 && first?.[0] === -180 && last?.[2] === 180) {
    areas.pop()
    areas[0] = [last[0], south, first[2], north]
  }
  return areas
}

export function containsArea(outer: Zone, inner: Zone, tolerance = 0): boolean {
  if (inner[1] < outer[1] - tolerance || inner[3] > outer[3] + tolerance) return false
  const span = longitudeWidth(outer[0], outer[2])
  if (span === 360) return true
  const offset = longitudeWidth(outer[0], inner[0]) % 360
  const start = offset >= 360 - tolerance ? 0 : offset
  return start + longitudeWidth(inner[0], inner[2]) <= span + tolerance
}

// Product boundaries published by Météo-France (EURW1S40, EURW1S100, EURAT01)
// and DWD (ICON-EU). The NOAA products and ARPEGE GLOB025 use world grids.
const regionalDomains: Record<string, Zone> = {
  'arome-0025': [-12, 37.5, 16, 55.4],
  'arome-001': [-12, 37.5, 16, 55.4],
  'arpege-01': [-32, 20, 42, 72],
  'icon-eu': [-23.5, 29.5, 62.5, 70.5]
}

const world: Zone = [-180, -90, 180, 90]
export const directDomains: Record<string, Zone> = {
  ...regionalDomains,
  gfs: world,
  'gfs-wave': world,
  'arpege-025': world
}

export function directCoverage(source: SourceSetting): Zone | undefined {
  if (source.model === 'arome') return regionalDomains['arome-' + (source.resolution || '0025')]
  if (source.model === 'arpege') return regionalDomains['arpege-' + (source.resolution || '025')]
  return regionalDomains[source.model]
}
