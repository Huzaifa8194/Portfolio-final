// The live city on the home page, so the page transition can fly its camera.
import type { City } from '@/city';

export const cityRef: { city: City | null } = { city: null };

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
