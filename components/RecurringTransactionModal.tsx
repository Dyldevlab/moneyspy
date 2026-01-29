import { useCategories } from '@/hooks/useCategories';
import { RecurringTransaction, RecurringFrequency } from '@/hooks/useRecurringTransactions';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface RecurringTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (transaction: Omit<RecurringTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  transaction?: RecurringTransaction;
}

const FREQUENCIES = [
  { key: 'daily' as RecurringFrequency, label: 'Quotidien', icon: '📅' },
  { key: 'weekly' as RecurringFrequency, label: 'Hebdomadaire', icon: '📆' },
  { key: 'monthly' as RecurringFrequency, label: 'Mensuel', icon: '🗓️' },
  { key: 'yearly' as RecurringFrequency, label: 'Annuel', icon: '📊' },
];

export function RecurringTransactionModal({
  visible,
  onClose,
  onSave,
  transaction,
}: RecurringTransactionModalProps) {
  const { categories } = useCategories();
  const [amount, setAmount] = useState(transaction?.amount.toString() || '');
  const [description, setDescription] = useState(transaction?.description || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    transaction?.category_id || null
  );
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    transaction?.frequency || 'monthly'
  );
  const [nextDate, setNextDate] = useState<Date>(
    transaction?.next_date ? new Date(transaction.next_date) : new Date()
  );
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer un montant valide');
      return;
    }

    if (!selectedCategory) {
      Alert.alert('Erreur', 'Veuillez sélectionner une catégorie');
      return;
    }

    if (!description) {
      Alert.alert('Erreur', 'Veuillez entrer une description');
      return;
    }

    setLoading(true);

    try {
      const category = categories.find(c => c.id === selectedCategory);
      if (!category) throw new Error('Catégorie introuvable');

      const finalAmount = category.type === 'expense'
        ? -Math.abs(parseFloat(amount))
        : Math.abs(parseFloat(amount));

      const startDate = new Date().toISOString();

      await onSave({
        category_id: selectedCategory,
        amount: finalAmount,
        description,
        frequency,
        start_date: startDate,
        next_date: nextDate.toISOString(),
        is_active: true,
      });

      Alert.alert('✅ Succès', 'Transaction récurrente créée !');
      onClose();
    } catch (error: any) {
      Alert.alert('❌ Erreur', error.message || 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Transaction Récurrente</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView}>
            {/* Montant */}
            <View style={styles.section}>
              <Text style={styles.label}>Montant (€)</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="rgba(255, 255, 255, 0.3)"
              />
            </View>

            {/* Description */}
            <View style={styles.section}>
              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholder="Ex: Loyer, Salaire..."
                placeholderTextColor="rgba(255, 255, 255, 0.3)"
              />
            </View>

            {/* Fréquence */}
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

            {/* Prochaine occurrence */}
            <View style={styles.section}>
              <Text style={styles.label}>📅 Prochaine occurrence</Text>
              <View style={styles.dateDisplay}>
                <Text style={styles.dateText}>
                  {nextDate.toLocaleDateString('fr-FR', {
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
                  onPress={() => setNextDate(new Date())}
                >
                  <Text style={styles.dateButtonText}>Aujourd'hui</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    setNextDate(tomorrow);
                  }}
                >
                  <Text style={styles.dateButtonText}>Demain</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => {
                    const nextWeek = new Date();
                    nextWeek.setDate(nextWeek.getDate() + 7);
                    setNextDate(nextWeek);
                  }}
                >
                  <Text style={styles.dateButtonText}>+7 jours</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => {
                    const nextMonth = new Date();
                    nextMonth.setMonth(nextMonth.getMonth() + 1);
                    setNextDate(nextMonth);
                  }}
                >
                  <Text style={styles.dateButtonText}>+1 mois</Text>
                </TouchableOpacity>
              </View>
            </View>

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
                        { borderColor: category.color },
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
                        { borderColor: category.color },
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

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>
                {loading ? 'Enregistrement...' : '✓ Enregistrer'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: '#1b263b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scrollView: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    padding: 12,
    color: '#fff',
    fontSize: 16,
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
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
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
    fontSize: 24,
    marginBottom: 4,
  },
  categoryName: {
    color: '#fff',
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '500',
  },
  saveButton: {
    backgroundColor: '#60a5fa',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  saveButtonDisabled: {
    backgroundColor: 'rgba(203, 213, 225, 0.2)',
  },
  saveButtonText: {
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
