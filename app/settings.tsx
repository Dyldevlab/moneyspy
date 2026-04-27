import { CurrencySelector } from '@/components/CurrencySelector';
import { NotificationSettings } from '@/components/NotificationSettings';
import { RecurringTransactionModal } from '@/components/RecurringTransactionModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useCategories } from '@/hooks/useCategories';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { useTransactions } from '@/hooks/useTransactions';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';
import { exportTransactionsToCSV, exportTransactionsToJSON } from '@/utils/exportTransactions';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const FREQUENCY_LABELS: Record<string, string> = {
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
  yearly: 'Annuel',
};

export default function SettingsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();
  const { session } = useAuth();

  const { transactions } = useTransactions();
  const { categories } = useCategories();
  const {
    recurringTransactions,
    addRecurringTransaction,
    deleteRecurringTransaction,
  } = useRecurringTransactions();
  const [recurringModalVisible, setRecurringModalVisible] = useState(false);

  const enrichedTransactions = useMemo(() => {
    return transactions.map(t => ({
      ...t,
      category: categories.find(c => c.id === t.category_id),
    }));
  }, [transactions, categories]);

  const handleExportCSV = async () => {
    try {
      await exportTransactionsToCSV(enrichedTransactions);
      haptic.success();
      toast.success('Export CSV partagé');
    } catch (error: unknown) {
      haptic.error();
      toast.error(getErrorMessage(error));
    }
  };

  const handleExportJSON = async () => {
    try {
      await exportTransactionsToJSON(transactions);
      haptic.success();
      toast.success('Export JSON partagé');
    } catch (error: unknown) {
      haptic.error();
      toast.error(getErrorMessage(error));
    }
  };

  const handleSignOut = () => {
    haptic.warning();
    Alert.alert(
      'Se déconnecter',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            haptic.success();
            router.replace('/login');
          },
        },
      ]
    );
  };

  const handleDeleteRecurring = (id: string, name: string) => {
    haptic.warning();
    Alert.alert(
      'Supprimer la transaction récurrente',
      `Voulez-vous vraiment supprimer "${name}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRecurringTransaction(id);
              haptic.success();
              toast.success('Transaction récurrente supprimée');
            } catch {
              haptic.error();
              toast.error('Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
          <IconSymbol name="chevron.left" size={20} color={theme.colors.primary} />
          <Text style={styles.backText}>Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Paramètres</Text>
      </View>

      <View style={styles.profileSection}>
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarLetter}>
              {session?.user?.email?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileEmail} numberOfLines={1}>
              {session?.user?.email || 'Utilisateur'}
            </Text>
            <Text style={styles.profileMeta}>Compte connecté</Text>
          </View>
        </View>
      </View>

      <Section title="Budget quotidien" theme={theme}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/budget-setup')}
          activeOpacity={0.7}
        >
          <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
            <IconSymbol name="sparkles" size={18} color={theme.colors.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Paie & charges fixes</Text>
            <Text style={styles.actionDescription}>
              Jour de paie, loyer, abos… pour calculer ton budget quotidien
            </Text>
          </View>
          <IconSymbol name="chevron.right" size={16} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/weekly-recap')}
          activeOpacity={0.7}
        >
          <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
            <IconSymbol name="chart.bar.fill" size={18} color={theme.colors.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Récap de la semaine</Text>
            <Text style={styles.actionDescription}>
              Top catégories, dépenses, comparaison vs semaine précédente
            </Text>
          </View>
          <IconSymbol name="chevron.right" size={16} color={theme.colors.textTertiary} />
        </TouchableOpacity>
      </Section>

      <Section title="Apparence" theme={theme}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
              <IconSymbol
                name={theme.mode === 'dark' ? 'moon.fill' : 'sun.max.fill'}
                size={18}
                color={theme.colors.primary}
              />
            </View>
            <Text style={styles.rowLabel}>Thème</Text>
          </View>
          <ThemeToggle />
        </View>
      </Section>

      <Section title="Notifications" theme={theme}>
        <NotificationSettings />
      </Section>

      <Section title="Devise" theme={theme}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
              <IconSymbol name="eurosign.circle.fill" size={18} color={theme.colors.primary} />
            </View>
            <Text style={styles.rowLabel}>Devise actuelle</Text>
          </View>
          <CurrencySelector />
        </View>
      </Section>

      <Section title="Export de données" theme={theme}>
        <TouchableOpacity style={styles.actionButton} onPress={handleExportCSV} activeOpacity={0.7}>
          <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
            <IconSymbol name="doc.text" size={18} color={theme.colors.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Exporter en CSV</Text>
            <Text style={styles.actionDescription}>
              Format tableur · {enrichedTransactions.length} transactions
            </Text>
          </View>
          <IconSymbol name="chevron.right" size={16} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleExportJSON} activeOpacity={0.7}>
          <View style={[styles.iconBubble, { backgroundColor: theme.colors.primarySoft }]}>
            <IconSymbol name="square.and.arrow.up" size={18} color={theme.colors.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Exporter en JSON</Text>
            <Text style={styles.actionDescription}>Sauvegarde complète des données</Text>
          </View>
          <IconSymbol name="chevron.right" size={16} color={theme.colors.textTertiary} />
        </TouchableOpacity>
      </Section>

      <Section
        title="Transactions récurrentes"
        theme={theme}
        action={
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setRecurringModalVisible(true)}
            activeOpacity={0.8}
          >
            <IconSymbol name="plus" size={14} color={theme.colors.textOnPrimary} weight="bold" />
            <Text style={styles.addButtonText}>Ajouter</Text>
          </TouchableOpacity>
        }
      >
        {recurringTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.iconBubble, styles.iconBubbleLarge, { backgroundColor: theme.colors.primarySoft }]}>
              <IconSymbol name="arrow.triangle.2.circlepath" size={24} color={theme.colors.primary} />
            </View>
            <Text style={styles.emptyText}>Aucune transaction récurrente</Text>
            <Text style={styles.emptySubtext}>
              Créez des transactions automatiques pour vos dépenses régulières (loyer, salaire, abonnements...)
            </Text>
          </View>
        ) : (
          recurringTransactions.map(rt => {
            const category = categories.find(c => c.id === rt.category_id);
            return (
              <View key={rt.id} style={styles.recurringCard}>
                <View style={styles.recurringHeader}>
                  <Text style={styles.recurringIcon}>{category?.icon || '💰'}</Text>
                  <View style={styles.recurringInfo}>
                    <Text style={styles.recurringTitle}>{rt.description}</Text>
                    <Text style={styles.recurringFrequency}>
                      {FREQUENCY_LABELS[rt.frequency]} · Prochaine : {new Date(rt.next_date).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.recurringAmount,
                      { color: rt.amount > 0 ? theme.colors.success : theme.colors.danger },
                    ]}
                  >
                    {rt.amount > 0 ? '+' : ''}
                    {rt.amount.toFixed(2)} €
                  </Text>
                </View>

                <View style={styles.recurringActions}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: rt.is_active ? theme.colors.successSoft : theme.colors.surfaceMedium },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: rt.is_active ? theme.colors.success : theme.colors.textTertiary },
                      ]}
                    >
                      {rt.is_active ? 'Actif' : 'Inactif'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.deleteButton, { backgroundColor: theme.colors.dangerSoft }]}
                    onPress={() => handleDeleteRecurring(rt.id!, rt.description)}
                    activeOpacity={0.7}
                  >
                    <IconSymbol name="trash" size={14} color={theme.colors.danger} />
                    <Text style={[styles.deleteText, { color: theme.colors.danger }]}>Supprimer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </Section>

      <Section title="À propos" theme={theme}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>MoneySpy</Text>
          <Text style={styles.infoVersion}>Version 1.0.0</Text>
          <Text style={styles.infoText}>
            Application de gestion budgétaire avec graphiques, alertes budget, transactions récurrentes et multi-devises.
          </Text>
        </View>
      </Section>

      <View style={styles.signOutContainer}>
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
          activeOpacity={0.7}
        >
          <IconSymbol name="arrow.right.square" size={18} color={theme.colors.danger} />
          <Text style={styles.signOutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </View>

      <RecurringTransactionModal
        visible={recurringModalVisible}
        onClose={() => setRecurringModalVisible(false)}
        onSave={addRecurringTransaction}
      />
    </ScrollView>
  );
}

function Section({
  title,
  children,
  action,
  theme,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  theme: ReturnType<typeof useTheme>['theme'];
}) {
  const styles = useMemo(() => makeStyles(theme), [theme]);
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius } = theme;
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    content: {
      paddingBottom: 60,
    },
    header: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.xl,
    },
    backButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginBottom: spacing.md,
      alignSelf: 'flex-start',
    },
    backText: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: '600',
    },
    title: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    profileSection: {
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.xxl,
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    avatarCircle: {
      width: 52,
      height: 52,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    avatarLetter: {
      color: colors.textOnPrimary,
      fontSize: 22,
      fontWeight: '800',
    },
    profileInfo: {
      flex: 1,
    },
    profileEmail: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
      marginBottom: 2,
    },
    profileMeta: {
      color: colors.textTertiary,
      fontSize: 12,
    },
    signOutContainer: {
      paddingHorizontal: spacing.xl,
      marginTop: spacing.md,
      marginBottom: spacing.xl,
    },
    signOutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.dangerSoft,
      borderRadius: radius.md,
      paddingVertical: spacing.lg,
      borderWidth: 1,
      borderColor: colors.danger,
    },
    signOutText: {
      color: colors.danger,
      fontSize: 14,
      fontWeight: '700',
    },
    section: {
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.xxl,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    sectionTitle: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    rowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      flex: 1,
    },
    rowLabel: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
    },
    iconBubble: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      justifyContent: 'center',
      alignItems: 'center',
    },
    iconBubbleLarge: {
      width: 56,
      height: 56,
      borderRadius: radius.md,
      marginBottom: spacing.md,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.md,
    },
    actionContent: {
      flex: 1,
    },
    actionTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      marginBottom: 2,
    },
    actionDescription: {
      color: colors.textTertiary,
      fontSize: 12,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      backgroundColor: colors.primary,
      borderRadius: radius.full,
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
    },
    addButtonText: {
      color: colors.textOnPrimary,
      fontSize: 13,
      fontWeight: '600',
    },
    emptyState: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.xxl,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyText: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      marginBottom: spacing.sm,
    },
    emptySubtext: {
      color: colors.textTertiary,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 18,
    },
    recurringCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.md,
    },
    recurringHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.md,
    },
    recurringIcon: {
      fontSize: 28,
    },
    recurringInfo: {
      flex: 1,
    },
    recurringTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      marginBottom: 2,
    },
    recurringFrequency: {
      color: colors.textTertiary,
      fontSize: 12,
    },
    recurringAmount: {
      fontSize: 16,
      fontWeight: '700',
    },
    recurringActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    statusBadge: {
      paddingVertical: 5,
      paddingHorizontal: spacing.md,
      borderRadius: radius.xs,
    },
    statusText: {
      fontSize: 12,
      fontWeight: '600',
    },
    deleteButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 5,
      paddingHorizontal: spacing.md,
      borderRadius: radius.xs,
    },
    deleteText: {
      fontSize: 12,
      fontWeight: '600',
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    infoTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 2,
    },
    infoVersion: {
      color: colors.textTertiary,
      fontSize: 12,
      marginBottom: spacing.md,
    },
    infoText: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },
  });
}
