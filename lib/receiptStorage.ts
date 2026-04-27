import { supabase } from '@/lib/supabase';

const BUCKET = 'receipts';
const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1h

const buildPath = (userId: string, transactionId: string) => `${userId}/${transactionId}.jpg`;

/**
 * Upload une image de ticket et renvoie le **path** dans le bucket (pas l'URL).
 * On stocke le path en DB plutôt qu'une URL signée pour éviter qu'elle n'expire :
 * l'URL signée est générée à la volée par {@link resolveReceiptSignedUrl} au moment
 * de l'affichage. `null` renvoyé si l'upload échoue.
 */
export async function uploadReceipt(
  imageUri: string,
  transactionId: string,
  userId: string
): Promise<string | null> {
  try {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    const arrayBuffer = await new Response(blob).arrayBuffer();

    const path = buildPath(userId, transactionId);

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (error) throw error;
    return path;
  } catch (err) {
    console.warn('[uploadReceipt]', err);
    return null;
  }
}

export async function deleteReceipt(transactionId: string, userId: string): Promise<void> {
  const path = buildPath(userId, transactionId);
  await supabase.storage.from(BUCKET).remove([path]);
}

/**
 * Génère une URL signée fraîche pour un reçu donné. À appeler juste avant l'affichage.
 * Accepte soit un path (`userId/txid.jpg`), soit une URL legacy stockée avant le fix
 * (renvoyée telle quelle, peut-être expirée — le caller gérera le 403 d'image).
 */
export async function resolveReceiptSignedUrl(
  pathOrLegacyUrl: string | null | undefined
): Promise<string | null> {
  if (!pathOrLegacyUrl) return null;
  // Compat ascendante : ancien stockage = URL complète déjà signée.
  if (/^https?:\/\//i.test(pathOrLegacyUrl)) return pathOrLegacyUrl;
  try {
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(pathOrLegacyUrl, SIGNED_URL_TTL_SECONDS);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}

/** Path déterministe pour un reçu — utile aux callers qui n'ont pas la valeur en DB. */
export function getReceiptPath(userId: string, transactionId: string): string {
  return buildPath(userId, transactionId);
}
