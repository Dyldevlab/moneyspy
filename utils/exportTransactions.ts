import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

interface Transaction {
  id: string;
  description?: string;
  amount: number;
  transaction_date: string;
  category?: {
    title: string;
    icon: string;
  };
}

export async function exportTransactionsToCSV(transactions: Transaction[]): Promise<void> {
  try {
    // Créer le contenu CSV
    const csvHeader = 'Date,Catégorie,Description,Montant\n';

    const csvRows = transactions.map(t => {
      const date = new Date(t.transaction_date).toLocaleDateString('fr-FR');
      const category = t.category?.title || 'Sans catégorie';
      const description = (t.description || 'Sans description').replace(/,/g, ';'); // Remplacer virgules
      const amount = t.amount.toFixed(2);

      return `${date},${category},${description},${amount}€`;
    }).join('\n');

    const csvContent = csvHeader + csvRows;

    // Créer le fichier
    const fileName = `MoneySpy_Transactions_${new Date().toISOString().split('T')[0]}.csv`;
    const fileUri = FileSystem.documentDirectory + fileName;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // Partager le fichier
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'Exporter les transactions',
        UTI: 'public.comma-separated-values-text',
      });
    } else {
      throw new Error('Le partage de fichiers n\'est pas disponible sur cet appareil');
    }

    return;
  } catch (error) {
    console.error('Erreur lors de l\'export CSV:', error);
    throw error;
  }
}

// Format JSON pour export complet
export async function exportTransactionsToJSON(transactions: any[]): Promise<void> {
  try {
    const jsonContent = JSON.stringify(transactions, null, 2);

    const fileName = `MoneySpy_Backup_${new Date().toISOString().split('T')[0]}.json`;
    const fileUri = FileSystem.documentDirectory + fileName;

    await FileSystem.writeAsStringAsync(fileUri, jsonContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Exporter les données',
      });
    } else {
      throw new Error('Le partage de fichiers n\'est pas disponible sur cet appareil');
    }

    return;
  } catch (error) {
    console.error('Erreur lors de l\'export JSON:', error);
    throw error;
  }
}
