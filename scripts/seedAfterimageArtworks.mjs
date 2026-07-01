import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, collection, doc, getFirestore, setDoc } from 'firebase-admin/firestore';
import { initialArtworks } from '../src/data/openCallAfterimageMockData.js';
import { validateAfterimageArtworks } from '../src/utils/validateAfterimageArtworks.js';

const OPEN_CALL_EVENT_ID = 'afterimage-2026';
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');

function parseEnvFile(content) {
  const parsed = {};

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const match = trimmed.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const key = match[1];
    let value = match[2] ?? '';

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    parsed[key] = value.replaceAll('\\n', '\n');
  }

  return parsed;
}

async function loadEnvFile(relativePath) {
  const filePath = path.resolve(projectRoot, relativePath);
  if (!existsSync(filePath)) {
    return {};
  }

  const fileContent = await readFile(filePath, 'utf8');
  return parseEnvFile(fileContent);
}

async function loadResolvedEnv() {
  const envFromFiles = {
    ...(await loadEnvFile('.env')),
    ...(await loadEnvFile('.env.local')),
  };

  return {
    ...envFromFiles,
    ...process.env,
  };
}

async function readServiceAccountFromFile(filePath) {
  const absolutePath = path.isAbsolute(filePath) ? filePath : path.resolve(projectRoot, filePath);
  const raw = await readFile(absolutePath, 'utf8');
  return JSON.parse(raw);
}

function normalizeServiceAccount(rawAccount) {
  if (!rawAccount || typeof rawAccount !== 'object') {
    throw new Error('Invalid service account payload.');
  }

  const projectId = rawAccount.project_id ?? rawAccount.projectId ?? '';
  const clientEmail = rawAccount.client_email ?? rawAccount.clientEmail ?? '';
  const privateKey = (rawAccount.private_key ?? rawAccount.privateKey ?? '').replaceAll('\\n', '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Service account payload is missing project_id, client_email, or private_key.');
  }

  return {
    projectId,
    clientEmail,
    privateKey,
  };
}

async function resolveServiceAccount(env) {
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return normalizeServiceAccount(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON));
  }

  const keyPath = env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH || env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyPath) {
    return normalizeServiceAccount(await readServiceAccountFromFile(keyPath));
  }

  if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY && env.FIREBASE_PROJECT_ID) {
    return normalizeServiceAccount({
      project_id: env.FIREBASE_PROJECT_ID,
      client_email: env.FIREBASE_CLIENT_EMAIL,
      private_key: env.FIREBASE_PRIVATE_KEY,
    });
  }

  throw new Error(
    'Missing Firebase Admin credentials. Set FIREBASE_SERVICE_ACCOUNT_KEY_PATH, FIREBASE_SERVICE_ACCOUNT_JSON, or GOOGLE_APPLICATION_CREDENTIALS.',
  );
}

function buildSeedArtwork(artwork, index) {
  const artist = artwork.artist ?? artwork.artistName ?? '';
  const title = artwork.title ?? artwork.artworkTitle ?? '';
  const material = artwork.material ?? artwork.medium ?? '';
  const image = artwork.image ?? artwork.imageUrl ?? '';

  return {
    id: artwork.id,
    artist,
    artistName: artwork.artistName ?? artist,
    artistEn: artwork.artistEn ?? '',
    title,
    artworkTitle: artwork.artworkTitle ?? title,
    titleEn: artwork.titleEn ?? '',
    material,
    medium: artwork.medium ?? material,
    size: artwork.size ?? '',
    year: artwork.year ?? '',
    desc: artwork.desc ?? artwork.note ?? '',
    note: artwork.note ?? artwork.desc ?? '',
    image,
    imageUrl: artwork.imageUrl ?? image,
    thumbnailImage: artwork.thumbnailImage ?? image,
    instagram: artwork.instagram ?? '',
    website: artwork.website ?? '',
    portfolioUrl: artwork.portfolioUrl ?? '',
    isVisible: artwork.isVisible ?? true,
    order: artwork.order ?? index + 1,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
}

function printValidationErrors(errors) {
  for (const error of errors) {
    const label = error.id ? `Artwork ${error.id}` : `Artwork index ${error.index}`;
    console.error(`[UNFRAME] ${label}`);

    for (const issue of error.issues) {
      console.error(`  - ${issue}`);
    }
  }
}

async function main() {
  const env = await loadResolvedEnv();
  const validationErrors = validateAfterimageArtworks(initialArtworks);

  if (validationErrors.length > 0) {
    console.error('[UNFRAME] Artwork validation failed. Seed aborted.');
    printValidationErrors(validationErrors);
    process.exit(1);
  }

  const serviceAccount = await resolveServiceAccount(env);

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.projectId,
        });

  const db = getFirestore(app);
  const artworksCollection = collection(db, 'openCallEvents', OPEN_CALL_EVENT_ID, 'artworks');

  console.log(`[UNFRAME] Seeding ${initialArtworks.length} artworks into openCallEvents/${OPEN_CALL_EVENT_ID}/artworks`);

  await Promise.all(
    initialArtworks.map((artwork, index) =>
      setDoc(doc(artworksCollection, artwork.id), buildSeedArtwork(artwork, index)),
    ),
  );

  console.log('[UNFRAME] Seed completed successfully.');
  console.log('Check Firestore collection: openCallEvents/afterimage-2026/artworks');
}

main().catch((error) => {
  console.error('[UNFRAME] Seed failed.');
  console.error(error);
  process.exitCode = 1;
});
