import QRCode from 'qrcode';

/** Client-side QR as a data URL — payload never leaves the browser for rendering. */
export async function qrDataUrl(
  data: string,
  options?: { size?: number; margin?: number },
): Promise<string> {
  const size = options?.size ?? 240;
  const margin = options?.margin ?? 2;
  return QRCode.toDataURL(data, {
    width: size,
    margin,
    errorCorrectionLevel: 'M',
    color: { dark: '#0f172a', light: '#ffffff' },
  });
}
