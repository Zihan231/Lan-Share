/**
 * Copy text. navigator.clipboard only exists in secure contexts (HTTPS/localhost), so on a plain-HTTP LAN
 * address phones block it; fall back to a hidden textarea + execCommand('copy'), which works on HTTP.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; // 16px: avoid iOS zoom
  document.body.appendChild(ta);
  try {
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length); // iOS needs an explicit range
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(ta);
  }
}

export const inviteText = (url: string) => `Join me on LANShare (same Wi-Fi, no internet needed): ${url}`;

/** Opens WhatsApp (app on phones, WhatsApp Web on desktop) with the invite pre-filled; the user picks the contact. */
export function whatsappInviteUrl(url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(inviteText(url))}`;
}

/** WhatsApp with arbitrary text pre-filled (used to forward a chat message). */
export const whatsappTextUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Native share sheet (any app). Only available in secure contexts, so callers should check canNativeShare. */
export const canNativeShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

export async function nativeShareInvite(url: string): Promise<void> {
  try {
    await navigator.share({ title: 'LANShare', text: inviteText(url), url });
  } catch {
    /* user dismissed the sheet */
  }
}
