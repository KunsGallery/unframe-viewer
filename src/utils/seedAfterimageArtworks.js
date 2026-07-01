// Manual seed utility only.
// Do not run automatically in production.
// This overwrites Firestore artwork documents by artwork id.

import { seedAfterimageArtworksToFirestore } from './afterimageFirestore';

export async function seedAfterimageArtworks() {
  await seedAfterimageArtworksToFirestore();
}
