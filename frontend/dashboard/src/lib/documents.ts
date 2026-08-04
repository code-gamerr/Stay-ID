import { api } from './api';

export async function uploadTenantDocument(
  userId: string,
  file: File,
  documentType: 'AADHAAR' | 'PAN' | 'PROFILE_PHOTO',
) {
  const dataBase64 = await fileToBase64(file);
  const { data } = await api.post(`/identity/tenants/${userId}/documents`, {
    documentType,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    dataBase64,
  });
  return data as { document_id: string; document_type: string; storage_url: string };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
