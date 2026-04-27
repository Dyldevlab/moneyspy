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

// Patterns supportés :
//   ISO       : 2024-12-31 ou 2024/12/31
//   FR/EU     : 31/12/2024, 31-12-24, 31.12.24, 1/1/24
//   US        : 12/31/2024 (détecté quand le 1er nombre > 12)
const DATE_REGEX_ISO = /\b(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})\b/;
const DATE_REGEX_DMY = /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})\b/g;

function isValidDateParts(day: number, month0: number, year: number): boolean {
  if (day < 1 || day > 31) return false;
  if (month0 < 0 || month0 > 11) return false;
  if (year < 2000 || year > 2100) return false;
  // Vérifie l'existence réelle (ex. 31/02 invalide)
  const d = new Date(year, month0, day);
  return d.getDate() === day && d.getMonth() === month0 && d.getFullYear() === year;
}

function parseDate(text: string): Date | null {
  const candidates: Date[] = [];

  // ISO d'abord (YYYY-MM-DD), peu ambigu
  const iso = text.match(DATE_REGEX_ISO);
  if (iso) {
    const year = parseInt(iso[1], 10);
    const month0 = parseInt(iso[2], 10) - 1;
    const day = parseInt(iso[3], 10);
    if (isValidDateParts(day, month0, year)) {
      candidates.push(new Date(year, month0, day));
    }
  }

  // DD/MM/YY ou MM/DD/YY : on tente DD/MM d'abord (contexte FR),
  // sinon MM/DD si le 1er nombre est > 12.
  for (const m of text.matchAll(DATE_REGEX_DMY)) {
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    let year = parseInt(m[3], 10);
    if (year < 100) year += 2000;

    let day: number;
    let month0: number;
    if (a > 12 && b <= 12) {
      day = a;
      month0 = b - 1;
    } else if (b > 12 && a <= 12) {
      day = b;
      month0 = a - 1;
    } else {
      // Ambigu : on suit la convention FR
      day = a;
      month0 = b - 1;
    }

    if (isValidDateParts(day, month0, year)) {
      candidates.push(new Date(year, month0, day));
    }
  }

  const now = new Date();
  // On prend la date la plus récente non future (la date d'achat est généralement la plus récente)
  const valid = candidates.filter((d) => d <= now).sort((a, b) => b.getTime() - a.getTime());
  return valid[0] ?? null;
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
