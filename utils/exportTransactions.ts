import { File, Paths } from 'expo-file-system';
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

async function writeAndShare(
  fileName: string,
  content: string,
  mimeType: string,
  dialogTitle: string,
  uti?: string
) {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(content);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Le partage de fichiers n'est pas disponible sur cet appareil");
  }

  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle,
    ...(uti ? { UTI: uti } : {}),
  });
}

export async function exportTransactionsToCSV(transactions: Transaction[]): Promise<void> {
  const csvHeader = 'Date,Catégorie,Description,Montant\n';
  const csvRows = transactions
    .map((t) => {
      const date = new Date(t.transaction_date).toLocaleDateString('fr-FR');
      const category = t.category?.title || 'Sans catégorie';
      const description = (t.description || 'Sans description').replace(/,/g, ';');
      const amount = t.amount.toFixed(2);
      return `${date},${category},${description},${amount}€`;
    })
    .join('\n');

  const fileName = `MoneySpy_Transactions_${new Date().toISOString().split('T')[0]}.csv`;
  await writeAndShare(
    fileName,
    csvHeader + csvRows,
    'text/csv',
    'Exporter les transactions',
    'public.comma-separated-values-text'
  );
}

export async function exportTransactionsToJSON(transactions: unknown[]): Promise<void> {
  const fileName = `MoneySpy_Backup_${new Date().toISOString().split('T')[0]}.json`;
  await writeAndShare(
    fileName,
    JSON.stringify(transactions, null, 2),
    'application/json',
    'Exporter les données'
  );
}
