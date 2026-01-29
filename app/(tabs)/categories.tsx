import { AddCategoryModal } from "@/components/AddCategoryModal";
import { CategoryDetailsModal } from "@/components/CategoryDetailsModal";
import { useCategories } from "@/hooks/useCategories";
import { Category } from "@/lib/supabase";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Card } from "react-native-paper";

export default function TabTwoScreen() {
  const { categories, loading, error, fetchCategories, deleteCategory } =
    useCategories();
  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);

  // Recharger les catégories quand l'écran revient au focus
  useFocusEffect(
    useCallback(() => {
      fetchCategories();
    }, [fetchCategories])
  );

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return "#ef4444";
    if (percentage >= 70) return "#f59e0b";
    return "#10b981";
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCategories();
    setRefreshing(false);
  };

  const handleCategoryPress = (category: any) => {
    setSelectedCategory(category);
    setIsDetailsModalVisible(true);
  };

  const handleEditCategory = (category: any) => {
    setCategoryToEdit(category);
    setIsModalVisible(true);
  };

  // 👇 Fonction pour éditer depuis le modal de détails
  const handleEditFromDetails = () => {
    setIsDetailsModalVisible(false);
    handleEditCategory(selectedCategory);
  };

  const handleDeleteCategory = async () => {
    if (!selectedCategory) return;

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
              setIsDetailsModalVisible(false);
              setSelectedCategory(null);
              await fetchCategories();
              Alert.alert("Succès", "Catégorie supprimée");
            } catch (err) {
              Alert.alert("Erreur", "Impossible de supprimer la catégorie");
            }
          },
        },
      ]
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.mainContainer, styles.centerContent]}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.mainContainer, styles.centerContent]}>
        <Text style={styles.errorText}>❌ {error}</Text>
      </View>
    );
  }

  if (categories.length === 0) {
    return (
      <View style={[styles.mainContainer, styles.centerContent]}>
        <Text style={styles.emptyText}>Aucune catégorie</Text>
        <Text style={styles.emptySubText}>
          Créez votre première catégorie !
        </Text>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => {
            setIsModalVisible(true);
            setCategoryToEdit(null);
          }}
        >
          <Text style={styles.addButtonText}>➕</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.mainContainer}>
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Mes Catégories</Text>
      </View>
      <View style={styles.container}>
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#fff"
            />
          }
          renderItem={({ item }) => {
            const spent = item.spent || 0;
            const percentage = (spent / item.budget) * 100;

            return (
              <TouchableOpacity
                onPress={() => handleCategoryPress(item)}
                activeOpacity={0.7}
              >
                <Card style={styles.card}>
                  <Card.Content style={styles.cardContent}>
                    <Text style={styles.icon}>{item.icon}</Text>
                    <Text style={styles.text}>{item.title}</Text>

                    <View style={styles.budgetContainer}>
                      <Text style={styles.budgetText}>
                        {spent.toFixed(0)}€ / {item.budget}€
                      </Text>
                    </View>

                    <View style={styles.progressBarContainer}>
                      <View
                        style={[
                          styles.progressBar,
                          {
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor:
                              item.color || getProgressColor(percentage),
                          },
                        ]}
                      />
                    </View>

                    <Text
                      style={[
                        styles.percentageText,
                        { color: item.color || getProgressColor(percentage) },
                      ]}
                    >
                      {percentage.toFixed(0)}%
                    </Text>
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => {
          setIsModalVisible(true);
          setCategoryToEdit(null);
        }}
      >
        <Text style={styles.addButtonText}>➕</Text>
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

const screenWidth = Dimensions.get("window").width;
const cardWidth = (screenWidth - 48) / 2;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: "transparent",
  },
  centerContent: {
    justifyContent: "center",
    alignItems: "center",
  },
  titleContainer: {
    marginTop: 60,
    paddingHorizontal: 20,
    marginBottom: 10,
    backgroundColor: "transparent",
  },
  title: {
    color: "white",
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
  },
  container: {
    flex: 1,
    paddingHorizontal: 8,
    marginTop: 12,
  },
  columnWrapper: {
    justifyContent: "space-between",
  },
  listContent: {
    paddingBottom: 14,
  },
  card: {
    width: cardWidth,
    margin: 12,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 16,
    maxHeight: 120,
    overflow: "hidden",
  },
  cardContent: {
    padding: 12,
  },
  budgetContainer: {
    marginBottom: 8,
  },
  icon: {
    fontSize: 24,
  },
  percentageText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  text: {
    color: "#1f2937",
    fontWeight: "600",
    fontSize: 14,
    marginBottom: 6,
  },
  budgetText: {
    color: "#6b7280",
    fontSize: 11,
    marginBottom: 8,
  },
  progressBarContainer: {
    width: "100%",
    height: 8,
    backgroundColor: "#e5e7eb",
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBar: {
    height: "100%",
    borderRadius: 10,
  },
  loadingText: {
    color: "white",
    fontSize: 18,
    marginTop: 12,
  },
  errorText: {
    color: "#ef4444",
    fontSize: 18,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  emptyText: {
    color: "white",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  emptySubText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 16,
  },
  addButtonText: {
    fontSize: 24,
    color: "white",
  },
  floatingButton: {
    position: "absolute",
    bottom: 30,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 12,
  },
});
