import { supabase } from '@/lib/supabase';

const BUCKET = 'receipts';

/**
 * Upload une photo de ticket dans Supabase Storage.
 * Convention : `<user_id>/<transaction_id>.jpg`
 * Retourne l'URL publique signée.
 */
export async function uploadReceipt(
  imageUri: string,
  transactionId: string
): Promise<string | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Non authentifié');

    // Lit l'image en blob
    const response = await fetch(imageUri);
    const blob = await response.blob();
    const arrayBuffer = await new Response(blob).arrayBuffer();

    const path = `${user.id}/${transactionId}.jpg`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (error) throw error;

    // URL signée valide 1h (renouvelable à chaque accès)
    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 60 * 60);

    return signed?.signedUrl ?? null;
  } catch (err) {
    console.warn('[uploadReceipt]', err);
    return null;
  }
}

export async function deleteReceipt(transactionId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const path = `${user.id}/${transactionId}.jpg`;
  await supabase.storage.from(BUCKET).remove([path]);
}

/**
 * Génère une URL signée fraîche pour une photo déjà uploadée.
 */
export async function getReceiptSignedUrl(transactionId: string): Promise<string | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const path = `${user.id}/${transactionId}.jpg`;
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 60 * 60);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}
