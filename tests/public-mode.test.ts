import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io, type Socket } from 'socket.io-client';
import { PROTOCOL_VERSION, generateKeyPair, joinMessage, peerIdFromPublicKey, sign, toB64u, type JoinAck } from '@lanshare/shared';
import { loadConfig } from '../server/src/config.js';
import { startServer, type RunningServer } from '../server/src/app.js';

let srv: RunningServer;
let url: string;
const sockets: Socket[] = [];

beforeAll(async () => {
  const cfg = loadConfig({ PUBLIC: '1', PORT: '1', HOST: '127.0.0.1' } as NodeJS.ProcessEnv);
  cfg.httpPort = 0 as number;
  cfg.httpPorts = undefined;
  srv = await startServer(cfg);
  url = `http://127.0.0.1:${srv.httpPort}`;
});
afterAll(async () => {
  sockets.forEach((s) => s.close());
  await srv.close();
});

async function join(room: string, o: { password?: string; approval?: boolean } = {}): Promise<JoinAck> {
  const kp = generateKeyPair();
  const pub = toB64u(kp.publicKey);
  const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true });
  sockets.push(s);
  const nonce = await new Promise<string>((res) => s.once('challenge', res));
  const id = peerIdFromPublicKey(kp.publicKey);
  return new Promise((resolve) =>
    s.emit('join', { roomId: room, peerId: id, publicKey: pub, name: 'T', sig: sign(joinMessage(room, nonce), kp.secretKey), password: o.password, requireApproval: o.approval, protocol: PROTOCOL_VERSION }, resolve),
  );
}

describe('public mode', () => {
  it('reports public mode and no LAN addresses or host status', async () => {
    const info = await (await fetch(`${url}/api/info`)).json();
    expect(info.publicMode).toBe(true);
    expect(info.urls.http).toEqual([]);
    expect(info.isHost).toBe(false);
  });

  it('has no shared lobby: short ids and the default room are refused', async () => {
    expect((await join('lanshare')).ok).toBe(false);
    expect((await join('abc')).ok).toBe(false);
    expect((await join('K7M2-QX9P')).ok).toBe(true);
  });

  it('lets whoever creates a room lock it with a password', async () => {
    expect((await join('LOCK-1234', { password: 'secret' })).ok).toBe(true);
    const wrong = await join('LOCK-1234', { password: 'nope' });
    expect(wrong.ok).toBe(false);
    expect((await join('LOCK-1234', { password: 'secret' })).ok).toBe(true);
  });
});
