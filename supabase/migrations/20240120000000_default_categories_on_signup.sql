-- ============================================================
-- MoneySpy : catégories par défaut au signup
-- À chaque création de compte, on insère 8 catégories prêtes à l'emploi
-- ============================================================

CREATE OR REPLACE FUNCTION create_default_categories_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO categories (user_id, title, icon, color, budget, type) VALUES
    (NEW.id, 'Salaire', '💰', '#10b981', 0, 'income'),
    (NEW.id, 'Alimentation', '🍔', '#f59e0b', 400, 'expense'),
    (NEW.id, 'Logement', '🏠', '#3b82f6', 800, 'expense'),
    (NEW.id, 'Transport', '🚗', '#ef4444', 100, 'expense'),
    (NEW.id, 'Loisirs', '🎮', '#8b5cf6', 150, 'expense'),
    (NEW.id, 'Abonnements', '📱', '#06b6d4', 50, 'expense'),
    (NEW.id, 'Santé', '🏥', '#ec4899', 50, 'expense'),
    (NEW.id, 'Épargne', '🐷', '#84cc16', 0, 'income');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_default_categories_for_user();
