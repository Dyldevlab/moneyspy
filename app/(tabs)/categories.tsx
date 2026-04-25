import { AddCategoryModal } from "@/components/AddCategoryModal";
import { CategoryDetailsModal } from "@/components/CategoryDetailsModal";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { CategoriesSkeleton } from "@/components/Skeleton";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/contexts/ToastContext";
import { useCategories } from "@/hooks/useCategories";
import { haptic } from "@/lib/haptics";
import { Category } from "@/lib/supabase";
import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function CategoriesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const toast = useToast();

  const { categories, loading, error, fetchCategories, deleteCategory } = useCategories();
  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return theme.colors.danger;
    if (percentage >= 70) return theme.colors.warning;
    return theme.colors.success;
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCategories();
    setRefreshing(false);
  };

  const handleCategoryPress = (category: Category) => {
    setSelectedCategory(category);
    setIsDetailsModalVisible(true);
  };

  const handleEditCategory = (category: Category | null) => {
    setCategoryToEdit(category);
    setIsModalVisible(true);
  };

  const handleEditFromDetails = () => {
    setIsDetailsModalVisible(false);
    handleEditCategory(selectedCategory);
  };

  const handleDeleteCategory = async () => {
    if (!selectedCategory) return;

    haptic.warning();
    Alert.alert(
      "Supprimer la catégorie",
      `Voulez-vous vraiment supprimer "${selectedCategory.title}" ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteCategory(selectedCategory.id);
              haptic.success();
              toast.success('Catégorie supprimée');
              setIsDetailsModalVisible(false);
              setSelectedCategory(null);
              await fetchCategories();
            } catch {
              haptic.error();
              toast.error("Impossible de supprimer la catégorie");
            }
          },
        },
      ]
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.mainContainer}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Mes catégories</Text>
          <Text style={styles.subtitle}>Chargement...</Text>
        </View>
        <CategoriesSkeleton />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.mainContainer}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Mes catégories</Text>
        </View>
        <ErrorState message={error} onRetry={() => fetchCategories()} />
      </View>
    );
  }

  if (categories.length === 0) {
    return (
      <View style={styles.mainContainer}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Mes catégories</Text>
          <Text style={styles.subtitle}>Aucune catégorie</Text>
        </View>
        <EmptyState
          icon="tag.fill"
          title="Crée ta première catégorie"
          description="Les catégories te permettent de classer tes dépenses (Alimentation, Transport, etc.) et de définir un budget mensuel pour chacune."
          actionLabel="Créer une catégorie"
          onAction={() => handleEditCategory(null)}
        />

        <AddCategoryModal
          visible={isModalVisible}
          onClose={() => {
            setIsModalVisible(false);
            setCategoryToEdit(null);
          }}
          categoryToEdit={categoryToEdit}
        />
      </View>
    );
  }

  return (
    <View style={styles.mainContainer}>
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Mes catégories</Text>
        <Text style={styles.subtitle}>
          {categories.length} catégorie{categories.length > 1 ? 's' : ''}
        </Text>
      </View>

      <FlatList
        data={categories}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
            progressBackgroundColor={theme.colors.surfaceStrong}
          />
        }
        renderItem={({ item }) => {
          const spent = item.spent || 0;
          const percentage = item.budget > 0 ? (spent / item.budget) * 100 : 0;
          const accentColor = item.color || theme.colors.primary;
          const progressColor = item.color || getProgressColor(percentage);
          const isIncome = item.type === 'income';

          return (
            <TouchableOpacity
              onPress={() => handleCategoryPress(item)}
              activeOpacity={0.85}
            >
              <View style={styles.card}>
                <View
                  style={[
                    styles.iconBubble,
                    { borderColor: accentColor, backgroundColor: accentColor + '15' },
                  ]}
                >
                  <Text style={styles.icon}>{item.icon}</Text>
                </View>

                <View style={styles.cardMiddle}>
                  <View style={styles.titleRow}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                    {isIncome && (
                      <View style={[styles.typeBadge, { backgroundColor: theme.colors.successSoft }]}>
                        <Text style={[styles.typeBadgeText, { color: theme.colors.success }]}>
                          Revenu
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.progressBarContainer}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: progressColor,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.metaRow}>
                    <Text style={styles.budgetText}>
                      {spent.toFixed(0)}€ / {item.budget}€
                    </Text>
                    <Text style={[styles.percentageText, { color: progressColor }]}>
                      {percentage.toFixed(0)}%
                    </Text>
                  </View>
                </View>

                <IconSymbol
                  name="chevron.right"
                  size={16}
                  color={theme.colors.textTertiary}
                />
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => handleEditCategory(null)}
        activeOpacity={0.85}
      >
        <IconSymbol name="plus" size={28} color={theme.colors.textOnPrimary} weight="bold" />
      </TouchableOpacity>

      <AddCategoryModal
        visible={isModalVisible}
        onClose={() => {
          setIsModalVisible(false);
          setCategoryToEdit(null);
        }}
        categoryToEdit={categoryToEdit}
      />

      {selectedCategory && (
        <CategoryDetailsModal
          visible={isDetailsModalVisible}
          onClose={() => {
            setIsDetailsModalVisible(false);
            setSelectedCategory(null);
          }}
          category={selectedCategory}
          onEdit={handleEditFromDetails}
          onDelete={handleDeleteCategory}
          onTransactionChange={fetchCategories}
        />
      )}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { colors, spacing, radius, shadows } = theme;

  return StyleSheet.create({
    mainContainer: {
      flex: 1,
    },
    centerContent: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    titleContainer: {
      paddingTop: 60,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.lg,
    },
    title: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 14,
      marginTop: 2,
    },
    listContent: {
      paddingHorizontal: spacing.xl,
      paddingBottom: 140,
    },
    separator: {
      height: spacing.md,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    iconBubble: {
      width: 48,
      height: 48,
      borderRadius: radius.full,
      borderWidth: 1.5,
      justifyContent: 'center',
      alignItems: 'center',
    },
    icon: {
      fontSize: 22,
    },
    cardMiddle: {
      flex: 1,
      gap: spacing.xs,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    cardTitle: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 15,
      flexShrink: 1,
    },
    typeBadge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: radius.xs,
    },
    typeBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.3,
    },
    progressBarContainer: {
      width: '100%',
      height: 5,
      backgroundColor: colors.divider,
      borderRadius: radius.xs,
      overflow: 'hidden',
      marginVertical: spacing.xs,
    },
    progressBar: {
      height: '100%',
      borderRadius: radius.xs,
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    budgetText: {
      color: colors.textTertiary,
      fontSize: 12,
      fontWeight: '500',
    },
    percentageText: {
      fontSize: 13,
      fontWeight: '700',
    },
    loadingText: {
      color: colors.text,
      fontSize: 15,
      marginTop: spacing.md,
    },
    errorText: {
      color: colors.danger,
      fontSize: 15,
      textAlign: 'center',
      paddingHorizontal: spacing.xl,
    },
    emptyIconCircle: {
      width: 80,
      height: 80,
      borderRadius: radius.full,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.xl,
    },
    emptyText: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '700',
      marginBottom: spacing.sm,
    },
    emptySubText: {
      color: colors.textSecondary,
      fontSize: 14,
    },
    floatingButton: {
      position: 'absolute',
      bottom: 110,
      right: spacing.xl,
      width: 60,
      height: 60,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      ...shadows.button,
    },
  });
}
