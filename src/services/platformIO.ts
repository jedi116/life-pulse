import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as Sharing from "expo-sharing";

import { consumeImportFixture, consumeNextPhotoUri, isE2EEnabled, recordShare, type RecordedShare } from "../lib/e2eRuntime";
import { getE2EPhotoUri } from "../lib/e2eScenario";
import { importFileSchema } from "../lib/validation";
import type { ImportFile } from "../types";

const DEFAULT_E2E_PHOTO_URI = getE2EPhotoUri();

export async function pickImportConfig() {
  if (isE2EEnabled()) {
    return consumeImportFixture();
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    multiple: false,
    copyToCacheDirectory: true
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  const file = result.assets[0];
  const content = await FileSystem.readAsStringAsync(file.uri, {
    encoding: FileSystem.EncodingType.UTF8
  });

  return importFileSchema.parse(JSON.parse(content));
}

export async function shareJsonPayload(kind: RecordedShare["kind"], fileName: string, payload: string) {
  if (isE2EEnabled()) {
    recordShare({
      kind,
      fileName,
      payload,
      createdAt: new Date().toISOString()
    });
    return;
  }

  const fileUri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(fileUri, payload, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(fileUri);
}

export async function pickPhotoFromLibrary() {
  if (isE2EEnabled()) {
    return consumeNextPhotoUri() ?? DEFAULT_E2E_PHOTO_URI;
  }

  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return undefined;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    quality: 0.8
  });

  if (result.canceled || !result.assets[0]) {
    return undefined;
  }

  return result.assets[0].uri;
}

export function validateImportFixture(payload: ImportFile | null) {
  return payload ? importFileSchema.parse(payload) : null;
}
