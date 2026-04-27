import { AddCategoryModal } from "@/components/AddCategoryModal";
import { CategoryDetailsModal } from "@/components/CategoryDetailsModal";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { ScrollAwareFab, ScrollAwareFabHandle } from "@/components/ScrollAwareFab";
import { CategoriesSkeleton } from "@/components/Skeleton";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/contexts/ToastContext";
import { useCategories } from "@/hooks/useCategories";
import { haptic } from "@/lib/haptics";
import { Category } from "@/lib/supabase";
import { useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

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
  const fabRef = useRef<ScrollAwareFabHandle>(null);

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
        onScroll={() => fabRef.current?.notifyScroll()}
        scrollEventThrottle={64}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
            progressBackgroundColor={theme.colors.surfaceStrong}
          />
        }
        renderItem={({ item, index }) => {
          const spent = item.spent || 0;
          const percentage = item.budget > 0 ? (spent / item.budget) * 100 : 0;
          const accentColor = item.color || theme.colors.primary;
          const progressColor = item.color || getProgressColor(percentage);
          const isIncome = item.type === 'income';
          const remaining = Math.max(item.budget - spent, 0);

          return (
            <Animated.View
              entering={FadeInDown.duration(320).delay(index * 35).springify().damping(20)}
            >
            <TouchableOpacity
              onPress={() => handleCategoryPress(item)}
              activeOpacity={0.7}
            >
              <View style={styles.card}>
                <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.cardTitleBlock}>
                      <Text style={styles.cardEmoji}>{item.icon}</Text>
                      <View style={styles.cardTitleText}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.cardSubLabel}>
                          {isIncome ? 'Revenu' : `Budget ${item.budget}€`}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardAmountBlock}>
                      <Text style={styles.cardAmount}>
                        {spent.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
                      </Text>
                      {!isIncome && (
                        <Text style={[styles.cardPercentage, { color: progressColor }]}>
                          {percentage.toFixed(0)}%
                        </Text>
                      )}
                    </View>
                  </View>

                  {!isIncome && (
                    <>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(percentage, 100)}%`,
                              backgroundColor: progressColor,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.cardRemaining}>
                        {remaining > 0
                          ? `Reste ${remaining.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€`
                          : 'Budget dépassé'}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </TouchableOpacity>
            </Animated.View>
          );
        }}
      />

      <ScrollAwareFab
        ref={fabRef}
        iconName="plus"
        accessibilityLabel="Ajouter une catégorie"
        onPress={() => handleEditCategory(null)}
      />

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
      height: spacing.sm,
    },
    card: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    accentBar: {
      width: 3,
    },
    cardBody: {
      flex: 1,
      paddingVertical: spacing.lg,
      paddingHorizontal: spacing.lg,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    cardTitleBlock: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    cardEmoji: {
      fontSize: 18,
      opacity: 0.85,
    },
    cardTitleText: {
      flex: 1,
    },
    cardTitle: {
      color: colors.text,
      fontWeight: '600',
      fontSize: 15,
      letterSpacing: -0.2,
    },
    cardSubLabel: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginTop: 2,
    },
    cardAmountBlock: {
      alignItems: 'flex-end',
    },
    cardAmount: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    cardPercentage: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.3,
      marginTop: 2,
    },
    progressTrack: {
      width: '100%',
      height: 3,
      backgroundColor: colors.divider,
      borderRadius: 2,
      overflow: 'hidden',
      marginTop: spacing.md,
    },
    progressFill: {
      height: '100%',
      borderRadius: 2,
    },
    cardRemaining: {
      color: colors.textTertiary,
      fontSize: 11,
      fontWeight: '500',
      marginTop: spacing.sm,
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
