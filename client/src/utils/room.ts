const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L: easy to read out or type

/** Random room code like K7M2-QX9P (8 symbols, ~40 bits): unguessable, so a room is private to whoever has the code. */
export function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const c = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}

export const normalizeRoomCode = (v: string) => v.trim().replace(/\s+/g, '').toUpperCase();

/** Room code from an invite link such as https://host/?room=K7M2-QX9P */
export function roomFromUrl(): string {
  try {
    return normalizeRoomCode(new URLSearchParams(location.search).get('room') ?? '');
  } catch {
    return '';
  }
}

/** Link that opens LANShare straight into a room. */
export function inviteLink(base: string, roomId: string | undefined): string {
  const url = base.replace(/\/+$/, '');
  return roomId && roomId !== 'lanshare' ? `${url}/?room=${encodeURIComponent(roomId)}` : url;
}
