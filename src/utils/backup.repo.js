import * as FileSystem from "expo-file-system";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import JSZip from "jszip";

// عدّل الأسماء حسب DB تبعك
const DBS = [
  { key: "DISTRIBUTOR", filename: "distributor.db" },
  { key: "LEDGER", filename: "ledger.db" },
  { key: "ACCOUNTING", filename: "accounting.db" },
];

// Expo SQLite databases path (مهم)
function sqliteDbPath(filename) {
  // في Expo غالباً تكون تحت FileSystem.documentDirectory + "SQLite/"
  return `${FileSystem.documentDirectory}SQLite/${filename}`;
}

export async function createFullBackupZip({ appName = "MyApp", plan = "BASIC" } = {}) {
  const zip = new JSZip();

  // meta
  const meta = {
    app: appName,
    plan,
    created_at: new Date().toISOString(),
    dbs: DBS.map((d) => d.filename),
    version: 1,
  };
  zip.file("meta.json", JSON.stringify(meta, null, 2));

  // add db files
  for (const d of DBS) {
    const path = sqliteDbPath(d.filename);

    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) {
      // إذا DB غير موجودة (مثلاً مود لسا ما انعمل)
      zip.file(`missing_${d.filename}.txt`, `Missing DB: ${d.filename}`);
      continue;
    }

    const b64 = await FileSystem.readAsStringAsync(path, {
      encoding: FileSystem.EncodingType.Base64,
    });

    zip.file(d.filename, b64, { base64: true });
  }

  const content = await zip.generateAsync({ type: "base64" });

  const outName = `backup_${new Date().toISOString().replace(/[:.]/g, "-")}.zip`;
  const outPath = `${FileSystem.documentDirectory}${outName}`;

  await FileSystem.writeAsStringAsync(outPath, content, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return { outPath, outName };
}

export async function shareBackupFile(path) {
  const can = await Sharing.isAvailableAsync();
  if (!can) return false;
  await Sharing.shareAsync(path);
  return true;
}

export async function pickBackupZipFile() {
  const res = await DocumentPicker.getDocumentAsync({
    type: ["application/zip", "application/x-zip-compressed"],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled) return null;
  const file = res.assets?.[0];
  if (!file?.uri) return null;

  return file.uri;
}

export async function restoreFullBackupZip(zipUri) {
  // اقرأ zip
  const b64 = await FileSystem.readAsStringAsync(zipUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const zip = await JSZip.loadAsync(b64, { base64: true });

  // تحقق meta
  const metaFile = zip.file("meta.json");
  if (!metaFile) throw new Error("الملف غير صالح: meta.json غير موجود");

  const metaStr = await metaFile.async("string");
  const meta = JSON.parse(metaStr || "{}");

  // فك dbs واستبدالها
  for (const d of DBS) {
    const zf = zip.file(d.filename);
    if (!zf) continue; // مسموح إذا مود ناقص

    const dbB64 = await zf.async("base64");
    const targetPath = sqliteDbPath(d.filename);

    // تأكد أن مجلد SQLite موجود
    const sqliteDir = `${FileSystem.documentDirectory}SQLite/`;
    const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
    if (!dirInfo.exists) await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });

    // ⚠️ مهم: لازم تسكر أي اتصال مفتوح بالـ DB قبل الاستبدال (عملياً: أعد تشغيل التطبيق بعد الاسترجاع)
    await FileSystem.writeAsStringAsync(targetPath, dbB64, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }

  return meta;
}
