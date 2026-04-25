import TextRecognition from '@react-native-ml-kit/text-recognition';
import * as ImagePicker from 'expo-image-picker';

export type ReceiptData = {
  amount: number | null;
  date: Date | null;
  merchant: string | null;
  rawText: string;
};

export type PickerSource = 'camera' | 'library';

export async function pickReceiptImage(source: PickerSource): Promise<string | null> {
  if (source === 'camera') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission caméra refusée');
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (result.canceled) return null;
    return result.assets[0].uri;
  }

  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Permission galerie refusée');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.8,
    allowsEditing: false,
  });
  if (result.canceled) return null;
  return result.assets[0].uri;
}

export async function extractReceiptData(imageUri: string): Promise<ReceiptData> {
  const result = await TextRecognition.recognize(imageUri);
  const rawText = result.text || '';

  return {
    amount: parseAmount(rawText),
    date: parseDate(rawText),
    merchant: parseMerchant(rawText),
    rawText,
  };
}

// ─── Parsers ───

const AMOUNT_REGEX = /(\d+)[,.](\d{2})\b/g;
const TOTAL_KEYWORDS = ['TOTAL', 'TTC', 'NET A PAYER', 'A PAYER', 'MONTANT', 'NET', 'CARTE'];

function parseAmount(text: string): number | null {
  const lines = text.split('\n');

  // Pass 1 : ligne contenant un mot-clé "TOTAL" / "TTC"
  for (const line of lines) {
    const upper = line.toUpperCase();
    if (TOTAL_KEYWORDS.some((k) => upper.includes(k))) {
      const matches = Array.from(line.matchAll(AMOUNT_REGEX));
      if (matches.length > 0) {
        // Si plusieurs montants sur la même ligne, prendre le dernier (souvent le total)
        const last = matches[matches.length - 1];
        const value = parseFloat(`${last[1]}.${last[2]}`);
        if (value > 0 && value < 100000) return value;
      }
    }
  }

  // Pass 2 : prendre le plus grand montant détecté (souvent le total final)
  const allMatches = Array.from(text.matchAll(AMOUNT_REGEX));
  let max = 0;
  for (const m of allMatches) {
    const v = parseFloat(`${m[1]}.${m[2]}`);
    if (v > max && v < 100000) max = v;
  }
  return max > 0 ? max : null;
}

const DATE_REGEX = /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})\b/;

function parseDate(text: string): Date | null {
  const match = text.match(DATE_REGEX);
  if (!match) return null;

  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  let year = parseInt(match[3], 10);
  if (year < 100) year += 2000;

  if (day < 1 || day > 31) return null;
  if (month < 0 || month > 11) return null;
  if (year < 2000 || year > 2100) return null;

  const date = new Date(year, month, day);
  // Pas dans le futur
  if (date > new Date()) return null;
  return date;
}

function parseMerchant(text: string): string | null {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return null;

  // Le nom du commerçant est généralement dans les 3 premières lignes,
  // composé de lettres, longueur raisonnable
  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const line = lines[i];
    const lettersOnly = line.replace(/[^a-zA-ZÀ-ÿ]/g, '');
    if (lettersOnly.length >= 3 && line.length <= 50) {
      return line.substring(0, 50);
    }
  }

  return lines[0].substring(0, 50);
}
