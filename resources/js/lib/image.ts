/** A photo prepared for the AI stylist: a resized JPEG for Claude and a small thumbnail to show in the chat. */
export interface PreparedImage {
    /** Base64 JPEG, without the data: prefix. */
    data: string;
    mediaType: 'image/jpeg';
    /** A small data: URL for the chat bubble. */
    thumbnail: string;
}

async function draw(file: File, maxSide: number, quality: number): Promise<string> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser couldn’t read that photo.');
    // White behind transparent PNGs, which JPEG can't keep.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Shrink a photo before it's sent: Claude doesn't need more than about 1,500px,
 * and smaller uploads are faster and stay well under the 5 MB limit.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
    if (!file.type.startsWith('image/')) throw new Error('Choose a photo (JPEG, PNG or similar).');
    if (file.size > 20 * 1024 * 1024) throw new Error('That photo is too large. Try one under 20 MB.');

    const [full, thumbnail] = await Promise.all([draw(file, 1500, 0.85), draw(file, 160, 0.7)]);

    return { data: full.slice(full.indexOf(',') + 1), mediaType: 'image/jpeg', thumbnail };
}
