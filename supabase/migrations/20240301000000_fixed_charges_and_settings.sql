-- ========================================================================
-- Fixed charges (loyer, EDF, internet, abonnements fixes...) + settings user
-- pour calculer le "reste à dépenser jusqu'à la prochaine paie".
-- ========================================================================

-- ─── Table : fixed_charges ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fixed_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  -- Jour du mois où la charge tombe (1..31). Pour les mois plus courts on
  -- clampe côté client (le 31 → dernier jour du mois cible).
  day_of_month INT NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  icon TEXT NOT NULL DEFAULT '🏠',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fixed_charges_user_id ON fixed_charges(user_id);

ALTER TABLE fixed_charges ENABLE ROW LEVEL SECURITY;

-- Postgres n'a pas de "CREATE POLICY IF NOT EXISTS" : on drop avant pour
-- pouvoir rejouer la migration sans erreur.
DROP POLICY IF EXISTS "Users can view their own fixed charges" ON fixed_charges;
CREATE POLICY "Users can view their own fixed charges"
  ON fixed_charges FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own fixed charges" ON fixed_charges;
CREATE POLICY "Users can insert their own fixed charges"
  ON fixed_charges FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own fixed charges" ON fixed_charges;
CREATE POLICY "Users can update their own fixed charges"
  ON fixed_charges FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own fixed charges" ON fixed_charges;
CREATE POLICY "Users can delete their own fixed charges"
  ON fixed_charges FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_fixed_charges_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS fixed_charges_updated_at_trigger ON fixed_charges;
CREATE TRIGGER fixed_charges_updated_at_trigger
  BEFORE UPDATE ON fixed_charges
  FOR EACH ROW EXECUTE FUNCTION update_fixed_charges_updated_at();


-- ─── Table : user_settings ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Jour du mois où le salaire tombe (1..31). NULL = non configuré.
  payday INT CHECK (payday BETWEEN 1 AND 31),
  -- Objectif d'épargne mensuel (en €). 0 = pas d'objectif explicite.
  monthly_savings_target DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (monthly_savings_target >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own settings" ON user_settings;
CREATE POLICY "Users can view their own settings"
  ON user_settings FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own settings" ON user_settings;
CREATE POLICY "Users can insert their own settings"
  ON user_settings FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own settings" ON user_settings;
CREATE POLICY "Users can update their own settings"
  ON user_settings FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own settings" ON user_settings;
CREATE POLICY "Users can delete their own settings"
  ON user_settings FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_user_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS user_settings_updated_at_trigger ON user_settings;
CREATE TRIGGER user_settings_updated_at_trigger
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_user_settings_updated_at();
