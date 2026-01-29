// DataTable.tsx
import * as React from "react";
import { StyleSheet } from "react-native";
import { DataTable } from "react-native-paper";

interface Category {
  title: string;
  icon: string;
  color?: string;
}

type TransactionItem = {
  id: string;
  description?: string;
  amount: number;
  transaction_date: string;
  category?: Category;
};

type MyDataTableProps = {
  items: TransactionItem[];
  onTransactionPress?: (transaction: TransactionItem) => void;
};

const MyDataTable: React.FC<MyDataTableProps> = ({ items, onTransactionPress }) => {
  const [page, setPage] = React.useState(0);
  const [numberOfItemsPerPageList] = React.useState([5, 10, 15]);
  const [itemsPerPage, setItemsPerPage] = React.useState(
    numberOfItemsPerPageList[0]
  );

  // Nombre total de pages, toujours au moins 1
  const numberOfPages = Math.max(Math.ceil(items.length / itemsPerPage), 1);

  // Index des items à afficher
  const from = page * itemsPerPage;
  const to = Math.min((page + 1) * itemsPerPage, items.length);

  React.useEffect(() => {
    setPage(0);
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  return (
    <DataTable style={styles.tableContainer}>
      {/* Header */}
      <DataTable.Header>
        <DataTable.Title style={{ flex: 2 }}>Description</DataTable.Title>
        <DataTable.Title style={{ flex: 1.5 }}>Catégorie</DataTable.Title>
        <DataTable.Title numeric style={{ flex: 1 }}>Montant</DataTable.Title>
      </DataTable.Header>

      {/* Rows */}
      {items.slice(from, to).map((item) => (
        <DataTable.Row
          key={item.id}
          onPress={() => onTransactionPress?.(item)}
          style={styles.row}
        >
          <DataTable.Cell style={{ flex: 2 }}>
            {item.description?.includes('(Récurrent)') ? '🔄 ' : ''}
            {item.description?.replace(' (Récurrent)', '') || 'Sans description'}
          </DataTable.Cell>
          <DataTable.Cell style={{ flex: 1.5 }}>
            {item.category ? `${item.category.icon} ${item.category.title}` : '—'}
          </DataTable.Cell>
          <DataTable.Cell
            numeric
            style={[
              { flex: 1 },
              item.amount >= 0 ? styles.positiveAmount : styles.negativeAmount
            ]}
          >
            {item.amount >= 0 ? '+' : ''}{item.amount.toFixed(2)} €
          </DataTable.Cell>
        </DataTable.Row>
      ))}

      {/* Pagination */}
      <DataTable.Pagination
        page={page}
        numberOfPages={numberOfPages}
        onPageChange={setPage}
        label={`${from + 1}-${to} sur ${items.length}`}
        numberOfItemsPerPageList={numberOfItemsPerPageList}
        onItemsPerPageChange={(newItemsPerPage) => {
          const value = Number(newItemsPerPage);
          setItemsPerPage(value);
          setPage(0);
        }}
        showFastPaginationControls
        selectPageDropdownLabel="Lignes"
      />
    </DataTable>
  );
};

export default MyDataTable;

const styles = StyleSheet.create({
  tableContainer: {
    flex: 0.6,
    alignSelf: "center",
    width: "90%",
    borderRadius: 8,
    padding: 5,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  row: {
    minHeight: 48,
  },
  positiveAmount: {
    color: '#10b981',
    fontWeight: '600',
  },
  negativeAmount: {
    color: '#ef4444',
    fontWeight: '600',
  },
});
