function openFiles() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('edunex-preview-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Browser storage is unavailable.'));
  });
}
async function operation(mode, transact) {
  const db = await openFiles();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('files', mode);
      const request = transact(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(new Error('The browser could not save or read this file.'));
      transaction.onabort = transaction.onerror;
    });
  } finally { db.close(); }
}
export async function storeFile(file, scope) {
  if (!file?.size) return null;
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose a file under 8 MB.');
  const id = scope + ':' + crypto.randomUUID();
  await operation('readwrite', store => store.put(file, id));
  return { id, name: file.name, type: file.type };
}
export function saveBlob(blob, name) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
export async function downloadFile(file) {
  const blob = await operation('readonly', store => store.get(file.id));
  if (!blob) throw new Error('This attachment is unavailable in this browser.');
  saveBlob(blob, file.name);
}
export async function imageData(file, pixels = 160) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Choose a JPG, PNG, or WebP image under 5 MB.');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = pixels;
  const side = Math.min(bitmap.width, bitmap.height);
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, pixels, pixels);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}
