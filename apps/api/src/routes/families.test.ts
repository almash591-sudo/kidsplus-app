import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cookieFrom, makeApp, pairDevice, setupParent, type TestApp } from '../test/helpers';

let t: TestApp;
beforeEach(async () => {
  t = await makeApp();
});
afterEach(() => t.close());

type Cookies = Record<string, string>;
const req = (method: string, url: string, cookies: Cookies, payload?: unknown) =>
  t.app.inject({
    method: method as 'GET',
    url,
    cookies,
    ...(payload !== undefined ? { payload: payload as object } : {}),
  });

const child = { nickname: 'Зайка', birthYear: 2023, birthMonth: 3, gender: 'f', languages: ['ru'] };

/** Администратор приглашает новую семью, сестра регистрируется по ссылке. */
async function twoFamilies() {
  const admin = await setupParent(t);
  const inv = await req('POST', '/api/parent/families/invites', admin, { name: 'Сестра' });
  expect(inv.statusCode).toBe(200);
  const accept = await t.app.inject({
    method: 'POST',
    url: '/api/parent/invites/accept',
    payload: {
      token: inv.json<{ token: string }>().token,
      email: 'sis@example.com',
      password: '0123456789',
    },
  });
  expect(accept.statusCode).toBe(200);
  return { admin, sister: { kp_session: cookieFrom(accept, 'kp_session') } };
}

describe('семьи (этап 23)', () => {
  it('дети, телефоны и снимки другой семьи не видны и недоступны', async () => {
    const { admin, sister } = await twoFamilies();
    const mine = (await req('POST', '/api/parent/children', admin, child)).json<{ id: string }>();
    const theirs = (await req('POST', '/api/parent/children', sister, child)).json<{
      id: string;
    }>();

    const adminKids = (await req('GET', '/api/parent/children', admin)).json<{ id: string }[]>();
    expect(adminKids.map((c) => c.id)).toEqual([mine.id]);
    const sisterKids = (await req('GET', '/api/parent/children', sister)).json<{ id: string }[]>();
    expect(sisterKids.map((c) => c.id)).toEqual([theirs.id]);

    expect((await req('GET', `/api/parent/children/${mine.id}/items`, sister)).statusCode).toBe(
      404,
    );
    expect((await req('DELETE', `/api/parent/children/${mine.id}`, sister)).statusCode).toBe(404);
    expect((await req('GET', `/api/parent/children/${theirs.id}/items`, admin)).statusCode).toBe(
      404,
    );
    const pair = await req('POST', '/api/parent/pairings', sister, {
      childId: mine.id,
      deviceName: 'телефон',
    });
    expect(pair.statusCode).toBe(404);
  });

  it('сестра не модерирует и не меняет библиотеку, но назначает материалы своим детям', async () => {
    const { admin, sister } = await twoFamilies();
    const mine = (await req('POST', '/api/parent/children', admin, child)).json<{ id: string }>();
    const theirs = (await req('POST', '/api/parent/children', sister, child)).json<{
      id: string;
    }>();
    expect((await req('GET', '/api/parent/moderation', sister)).statusCode).toBe(403);
    expect((await req('GET', '/api/parent/families', sister)).statusCode).toBe(403);
    expect((await req('GET', '/api/parent/me', sister)).json()).toMatchObject({ isAdmin: false });

    const deckBody = { title: 'Фрукты', lang: 'ru', category: 'english', childIds: [mine.id] };
    const deck = await req('POST', '/api/parent/decks', admin, deckBody);
    expect(deck.statusCode).toBe(201);
    const id = deck.json<{ id: string }>().id;
    expect((await req('POST', '/api/parent/decks', sister, deckBody)).statusCode).toBe(403);

    // Сестра «переименовывает» и назначает своему ребёнку: название не меняется, назначение — да.
    const put = await req('PUT', `/api/parent/decks/${id}`, sister, {
      ...deckBody,
      title: 'Чужое',
      childIds: [theirs.id],
    });
    expect(put.statusCode).toBe(200);
    expect(put.json()).toMatchObject({ title: 'Фрукты' });
    const items = (await req('GET', `/api/parent/children/${theirs.id}/items`, sister)).json<
      unknown[]
    >();
    expect(items).toHaveLength(1);
    // Назначение ребёнку администратора не пропало.
    const adminItems = (await req('GET', `/api/parent/children/${mine.id}/items`, admin)).json<
      unknown[]
    >();
    expect(adminItems).toHaveLength(1);

    const overview = (await req('GET', '/api/parent/families', admin)).json<{
      families: { name: string; children: number }[];
    }>();
    expect(overview.families.map((f) => [f.name, f.children])).toEqual([
      ['Основная семья', 1],
      ['Сестра', 1],
    ]);
  });

  it('изоляция аудиотеки, голоса семьи, PIN, push, квоты снимков и childIds (этап 60)', async () => {
    const { admin, sister } = await twoFamilies();
    const mine = (await req('POST', '/api/parent/children', admin, child)).json<{ id: string }>();
    const theirs = (await req('POST', '/api/parent/children', sister, child)).json<{
      id: string;
    }>();
    const adminDevice = await pairDevice(t, admin, mine.id);
    const sisterDevice = await pairDevice(t, sister, theirs.id);

    // 1. childIds на общих материалах не утекают в чужую семью, чужой childId нельзя назначить.
    const deck = (
      await req('POST', '/api/parent/decks', admin, {
        title: 'Цвета',
        lang: 'ru',
        category: 'english',
        childIds: [mine.id],
      })
    ).json<{ id: string; childIds: string[] }>();
    expect(deck.childIds).toEqual([mine.id]);
    const sisterDecks = (await req('GET', '/api/parent/decks', sister)).json<
      { id: string; childIds: string[] }[]
    >();
    expect(sisterDecks[0]!.childIds).toEqual([]);
    expect(
      (
        await req('PUT', `/api/parent/decks/${deck.id}`, sister, {
          title: 'Цвета',
          lang: 'ru',
          category: 'english',
          childIds: [mine.id],
        })
      ).statusCode,
    ).toBe(400);

    // 2. Приватный трек аудиотеки (даже forKids=true) недоступен чужой семье и её устройствам.
    const mp3 = Buffer.from([0x49, 0x44, 0x33, ...Array.from({ length: 997 }, (_, i) => i % 256)]);
    const trackRes = await t.app.inject({
      method: 'POST',
      url: `/api/parent/audio?title=${encodeURIComponent('Сказка')}&forKids=1`,
      cookies: admin,
      headers: { 'content-type': 'audio/mpeg' },
      payload: mp3,
    });
    expect(trackRes.statusCode).toBe(201);
    const track = trackRes.json<{ url: string }>();
    expect((await req('GET', track.url, admin)).statusCode).toBe(200);
    expect((await req('GET', track.url, adminDevice)).statusCode).toBe(200);
    expect((await req('GET', track.url, sister)).statusCode).toBe(404);
    expect((await req('GET', track.url, sisterDevice)).statusCode).toBe(404);

    // 3. Запись «маминого голоса» (family_phrases) через /api/media/:id недоступна чужой семье.
    const voiceUpload = await t.app.inject({
      method: 'POST',
      url: '/api/parent/media/audio',
      cookies: admin,
      headers: { 'content-type': 'audio/mpeg' },
      payload: mp3,
    });
    expect(voiceUpload.statusCode).toBe(201);
    const voiceRef = voiceUpload.json<{ id: string; url: string }>();
    expect(
      (
        await req('POST', '/api/parent/family-phrases', admin, {
          kind: 'correct',
          label: 'Молодец',
          audioId: voiceRef.id,
        })
      ).statusCode,
    ).toBe(201);
    expect((await req('GET', voiceRef.url, admin)).statusCode).toBe(200);
    expect((await req('GET', voiceRef.url, adminDevice)).statusCode).toBe(200);
    expect((await req('GET', voiceRef.url, sister)).statusCode).toBe(404);
    expect((await req('GET', voiceRef.url, sisterDevice)).statusCode).toBe(404);

    // 4. PIN детского режима — раздельный у каждой семьи.
    expect((await req('PUT', '/api/parent/settings/pin', admin, { pin: '1111' })).statusCode).toBe(
      200,
    );
    expect((await req('GET', '/api/parent/settings/pin', sister)).json()).toEqual({
      pinSet: false,
    });
    expect((await req('PUT', '/api/parent/settings/pin', sister, { pin: '2222' })).statusCode).toBe(
      200,
    );
    expect((await req('POST', '/api/kid/unlock', adminDevice, { pin: '1111' })).json()).toEqual({
      ok: true,
    });
    expect((await req('POST', '/api/kid/unlock', adminDevice, { pin: '2222' })).json()).toEqual({
      ok: false,
    });
    expect((await req('POST', '/api/kid/unlock', sisterDevice, { pin: '2222' })).json()).toEqual({
      ok: true,
    });
    expect((await req('POST', '/api/kid/unlock', sisterDevice, { pin: '1111' })).json()).toEqual({
      ok: false,
    });

    // 5. Push-подписка другой семьи не читается, не перезаписывается и не удаляется.
    const sub = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/admin-secret-endpoint',
      keys: { p256dh: 'BPx'.padEnd(80, 'x'), auth: 'auth-secret-16' },
      kinds: ['day_done'],
    };
    expect((await req('PUT', '/api/parent/push/subscription', admin, sub)).statusCode).toBe(200);
    expect(
      (await req('POST', '/api/parent/push/status', sister, { endpoint: sub.endpoint })).json(),
    ).toEqual({ kinds: null });
    expect((await req('PUT', '/api/parent/push/subscription', sister, sub)).statusCode).toBe(403);
    expect(
      (await req('POST', '/api/parent/push/unsubscribe', sister, { endpoint: sub.endpoint }))
        .statusCode,
    ).toBe(204);
    expect(
      (await req('POST', '/api/parent/push/status', admin, { endpoint: sub.endpoint })).json(),
    ).toEqual({ kinds: ['day_done'] });

    // 6. Квота и объём снимков камеры считаются отдельно на каждую семью.
    const jpg = Buffer.alloc(1000, 7);
    jpg.set([0xff, 0xd8, 0xff, 0xe0]);
    const capRes = await t.app.inject({
      method: 'POST',
      url: '/api/kid/captures?kind=photo&mime=image/jpeg',
      cookies: adminDevice,
      headers: { 'content-type': 'application/octet-stream' },
      payload: jpg,
    });
    expect(capRes.statusCode).toBe(201);
    const adminUsage = (await req('GET', '/api/parent/captures/usage', admin)).json<{
      bytes: number;
    }>();
    const sisterUsage = (await req('GET', '/api/parent/captures/usage', sister)).json<{
      bytes: number;
    }>();
    expect(adminUsage.bytes).toBe(jpg.byteLength);
    expect(sisterUsage.bytes).toBe(0);
  });
});
