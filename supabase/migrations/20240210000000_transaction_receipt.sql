-- ============================================================
-- MoneySpy : photo de ticket attachée à chaque transaction
-- ============================================================

-- Colonne pour stocker l'URL publique du ticket (Supabase Storage)
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS receipt_url TEXT;

-- Bucket Storage à créer manuellement (instructions ci-dessous)
-- ⚠️ À exécuter dans le Supabase Dashboard > Storage > New bucket :
--    - Name: receipts
--    - Public: false
--    - File size limit: 5 MB
--    - Allowed MIME types: image/jpeg, image/png, image/heic
--
-- Puis policies RLS via SQL :
--    voir l'éditeur Storage > Policies, créer les 4 policies suivantes :

-- 🔓 Lecture : un utilisateur peut lire ses propres tickets
-- (à exécuter dans le SQL Editor APRÈS création du bucket)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'receipts') THEN
    -- Policy : SELECT
    INSERT INTO storage.policies (id, bucket_id, name, definition, command)
    VALUES (
      gen_random_uuid(),
      'receipts',
      'Users read own receipts',
      '(bucket_id = ''receipts''::text) AND (auth.uid() = ((storage.foldername(name))[1])::uuid)',
      'SELECT'
    ) ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- Note : si le DO $$ ci-dessus ne fonctionne pas (selon ta version Supabase),
-- crée les policies via l'UI Storage > receipts > Policies :
--
-- 1. SELECT : (bucket_id = 'receipts') AND (auth.uid()::text = (storage.foldername(name))[1])
-- 2. INSERT : (bucket_id = 'receipts') AND (auth.uid()::text = (storage.foldername(name))[1])
-- 3. UPDATE : (bucket_id = 'receipts') AND (auth.uid()::text = (storage.foldername(name))[1])
-- 4. DELETE : (bucket_id = 'receipts') AND (auth.uid()::text = (storage.foldername(name))[1])
--
-- Convention de nommage des fichiers : <user_id>/<transaction_id>.jpg
-- Cela permet aux policies de vérifier que l'utilisateur est bien propriétaire
-- via le 1er segment du path.
