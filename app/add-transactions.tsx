// app/add-transaction.tsx
import { useCategories } from '@/hooks/useCategories';
import { RecurringFrequency } from '@/hooks/useRecurringTransactions';
import { supabase } from '@/lib/supabase';
import { LinearGradient } from "expo-linear-gradient";
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const FREQUENCIES = [
  { key: 'daily' as RecurringFrequency, label: 'Quotidien', icon: '📅' },
  { key: 'weekly' as RecurringFrequency, label: 'Hebdomadaire', icon: '📆' },
  { key: 'monthly' as RecurringFrequency, label: 'Mensuel', icon: '🗓️' },
  { key: 'yearly' as RecurringFrequency, label: 'Annuel', icon: '📊' },
];

export default function AddTransactionScreen() {
  const { categories } = useCategories();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [transactionDate, setTransactionDate] = useState<Date>(new Date());

  // Nouveaux états pour les transactions récurrentes
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');

  const handleSubmit = async () => {
    // Validation
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer un montant valide');
      return;
    }

    if (!selectedCategory) {
      Alert.alert('Erreur', 'Veuillez sélectionner une catégorie');
      return;
    }

    setLoading(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Non authentifié');

      // Récupérer le type de la catégorie
      const category = categories.find(c => c.id === selectedCategory);

      if (!category) throw new Error('Catégorie introuvable');

      const finalAmount = category.type === 'expense'
        ? -Math.abs(parseFloat(amount))
        : Math.abs(parseFloat(amount));

      if (isRecurring) {
        // Créer une transaction récurrente
        const recurringData = {
          user_id: user.id,
          category_id: selectedCategory,
          amount: finalAmount,
          description: description || `Transaction ${category.title}`,
          frequency,
          start_date: new Date().toISOString(),
          next_date: new Date().toISOString(),
          is_active: true,
        };

        const { error } = await supabase
          .from('recurring_transactions')
          .insert(recurringData)
          .select();

        if (error) throw error;

        Alert.alert('✅ Succès', 'Transaction récurrente créée !', [
          {
            text: 'OK',
            onPress: () => router.back()
          }
        ]);
      } else {
        // Créer une transaction simple
        const transactionData = {
          user_id: user.id,
          category_id: selectedCategory,
          amount: finalAmount,
          description: description || `Transaction ${category.title}`,
          transaction_date: transactionDate.toISOString(),
        };

        const { error } = await supabase
          .from('transactions')
          .insert(transactionData)
          .select();

        if (error) throw error;

        Alert.alert('✅ Succès', 'Transaction ajoutée !', [
          {
            text: 'OK',
            onPress: () => router.back()
          }
        ]);
      }

      // Reset
      setAmount('');
      setDescription('');
      setSelectedCategory(null);
      setTransactionDate(new Date());
      setIsRecurring(false);
      setFrequency('monthly');

    } catch (error: any) {
      Alert.alert('❌ Erreur', error.message || 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  // Séparer revenus et dépenses
  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <LinearGradient
      colors={["#0a0f1c", "#0d1b2a", "#1b263b", "#2d4059"]}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView style={styles.scrollView}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerButton}
            >
              <Text style={styles.cancelButton}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Nouvelle transaction</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Montant */}
          <View style={styles.section}>
            <Text style={styles.label}>Montant (€)</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="rgba(255, 255, 255, 0.3)"
            />
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.label}>Description (optionnel)</Text>
            <TextInput
              style={styles.textInput}
              value={description}
              onChangeText={setDescription}
              placeholder="Ex: Courses du mois"
              placeholderTextColor="rgba(255, 255, 255, 0.3)"
            />
          </View>

          {/* Date de transaction (pour transactions normales uniquement) */}
          {!isRecurring && (
            <View style={styles.section}>
              <Text style={styles.label}>📅 Date de la transaction</Text>
              <View style={styles.dateDisplay}>
                <Text style={styles.dateText}>
                  {transactionDate.toLocaleDateString('fr-FR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>
              </View>
              <View style={styles.dateButtons}>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => setTransactionDate(new Date())}
                >
                  <Text style={styles.dateButtonText}>Aujourd'hui</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => {
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    setTransactionDate(yesterday);
                  }}
                >
                  <Text style={styles.dateButtonText}>Hier</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => {
                    const lastWeek = new Date();
                    lastWeek.setDate(lastWeek.getDate() - 7);
                    setTransactionDate(lastWeek);
                  }}
                >
                  <Text style={styles.dateButtonText}>-7 jours</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => {
                    const lastMonth = new Date();
                    lastMonth.setMonth(lastMonth.getMonth() - 1);
                    setTransactionDate(lastMonth);
                  }}
                >
                  <Text style={styles.dateButtonText}>-1 mois</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Toggle Transaction Récurrente */}
          <View style={styles.section}>
            <View style={styles.recurringToggle}>
              <View style={styles.recurringInfo}>
                <Text style={styles.recurringLabel}>🔄 Transaction récurrente</Text>
                <Text style={styles.recurringDescription}>
                  {isRecurring ? 'Créera automatiquement cette transaction' : 'Activer pour répéter automatiquement'}
                </Text>
              </View>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: '#3e3e3e', true: '#60a5fa' }}
                thumbColor={isRecurring ? '#fff' : '#f4f3f4'}
              />
            </View>
          </View>

          {/* Options de fréquence (si récurrent activé) */}
          {isRecurring && (
            <View style={styles.section}>
              <Text style={styles.label}>Fréquence</Text>
              <View style={styles.frequencyGrid}>
                {FREQUENCIES.map((freq) => (
                  <TouchableOpacity
                    key={freq.key}
                    style={[
                      styles.frequencyCard,
                      frequency === freq.key && styles.frequencyCardSelected,
                    ]}
                    onPress={() => setFrequency(freq.key)}
                  >
                    <Text style={styles.frequencyIcon}>{freq.icon}</Text>
                    <Text style={styles.frequencyLabel}>{freq.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Catégories - Revenus */}
          {incomeCategories.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💰 Revenus</Text>
              <View style={styles.categoriesGrid}>
                {incomeCategories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryCard,
                      selectedCategory === category.id && styles.categoryCardSelected,
                      { borderColor: category.color }
                    ]}
                    onPress={() => setSelectedCategory(category.id)}
                  >
                    <Text style={styles.categoryIcon}>{category.icon}</Text>
                    <Text style={styles.categoryName}>{category.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Catégories - Dépenses */}
          {expenseCategories.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💸 Dépenses</Text>
              <View style={styles.categoriesGrid}>
                {expenseCategories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryCard,
                      selectedCategory === category.id && styles.categoryCardSelected,
                      { borderColor: category.color }
                    ]}
                    onPress={() => setSelectedCategory(category.id)}
                  >
                    <Text style={styles.categoryIcon}>{category.icon}</Text>
                    <Text style={styles.categoryName}>{category.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Bouton de validation */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              (!amount || !selectedCategory || loading) && styles.submitButtonDisabled
            ]}
            onPress={handleSubmit}
            disabled={!amount || !selectedCategory || loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Ajout en cours...' : isRecurring ? '🔄 Créer transaction récurrente' : '✓ Ajouter la transaction'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerButton: {
    padding: 5,
  },
  cancelButton: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 10,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    padding: 0,
  },
  textInput: {
    fontSize: 16,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    color: '#fff',
  },
  recurringToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(96, 165, 250, 0.1)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
  },
  recurringInfo: {
    flex: 1,
    marginRight: 12,
  },
  recurringLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  recurringDescription: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
  },
  frequencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  frequencyCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 12,
    alignItems: 'center',
  },
  frequencyCardSelected: {
    backgroundColor: 'rgba(96, 165, 250, 0.2)',
    borderColor: '#60a5fa',
  },
  frequencyIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  frequencyLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#fff',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCard: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  categoryCardSelected: {
    backgroundColor: 'rgba(96, 165, 250, 0.2)',
    borderWidth: 2,
  },
  categoryIcon: {
    fontSize: 32,
    marginBottom: 5,
  },
  categoryName: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
    color: '#fff',
  },
  submitButton: {
    backgroundColor: '#60a5fa',
    margin: 20,
    marginTop: 10,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  submitButtonDisabled: {
    backgroundColor: 'rgba(203, 213, 225, 0.2)',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dateDisplay: {
    backgroundColor: 'rgba(96, 165, 250, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.3)',
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  dateText: {
    color: '#60a5fa',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  dateButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dateButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  dateButtonText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '500',
  },
});
