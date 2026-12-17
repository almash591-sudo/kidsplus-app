import { createHash } from 'node:crypto';
import { schema } from '@kidsplus/db';
import { gameCategory, gameInput, type Game } from '@kidsplus/shared/api';
import { gameImageIds, gameSpec } from '@kidsplus/shared/games';
import { WORLD_FEATURED_LESSON_KEYS, WORLD_LESSONS } from '@kidsplus/shared/world-lessons';
import { asc, desc, eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { requireParent } from '../auth';
import type { Ctx } from '../context';
import { idFrom, notFound, parse } from '../lib/http';
import { assignOnly, childIdsByRef, syncChildItems } from '../services/child-items';
import { assertImages } from '../services/media';

const { childItems, children, interactives } = schema;

// Постоянные идентификаторы позволяют добавить библиотеку одной атомарной вставкой,
// не дублируя и не перезаписывая уже отредактированные материалы.
const worldLibrary = WORLD_LESSONS.map(({ key, spec }, i) => {
  const hash = createHash('sha256').update(`kidsplus/world-lesson/${key}`).digest('hex');
  const id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  const { kind, ...params } = gameSpec.parse(spec);
  return {
    key,
    id,
    title: spec.heading,
    kind,
    params,
    category: 'general',
    // Библиотека сортируется по createdAt убывающе. Сохраняем порядок программы при импорте.
    offset: i,
  };
});

/**
 * Игры (п. 5.6 ТЗ): родитель создаёт игру из готовых видов, задаёт параметры
 * (проверяются схемой gameSpec) и назначает детям.
 */
export function gamesRoutes(app: FastifyInstance, ctx: Ctx) {
  const { db } = ctx;
  const preHandler = requireParent(ctx);

  const load = async (familyId: string, id?: string): Promise<Game[]> => {
    const rows = await db
      .select()
      .from(interactives)
      .where(id ? eq(interactives.id, id) : undefined)
      .orderBy(desc(interactives.createdAt), interactives.title);
    const childIds = await childIdsByRef(
      db,
      'interactive',
      rows.map((r) => r.id),
      familyId,
    );
    return rows.flatMap((r) => {
      const spec = gameSpec.safeParse({ ...(r.params as object), kind: r.kind });
      return spec.success
        ? [
            {
              id: r.id,
              title: r.title,
              category: gameCategory(r.category),
              spec: spec.data,
              childIds: childIds.get(r.id) ?? [],
            },
          ]
        : [];
    });
  };
  const one = async (id: string, familyId: string) => {
    const [game] = await load(familyId, id);
    if (!game) throw notFound('игра не найдена');
    return game;
  };

  app.get('/api/parent/games', { preHandler }, (request) => load(request.parent!.familyId));

  app.post('/api/parent/games/world-library', { preHandler }, async (request) => {
    const now = ctx.now().getTime();
    const featuredIds = worldLibrary
      .filter(({ key }) => WORLD_FEATURED_LESSON_KEYS.includes(key))
      .map(({ id }) => id);
    const added = await db.transaction(async (tx) => {
      const imported = await tx
        .insert(interactives)
        .values(
          worldLibrary.map(({ key: _key, offset, ...game }) => ({
            ...game,
            createdAt: new Date(now - offset),
          })),
        )
        .onConflictDoNothing({ target: interactives.id })
        .returning({ id: interactives.id });

      // Put the current featured block at the start of each child's playlist. Existing items
      // keep their relative order; repeated imports do not keep shifting the playlist.
      const familyChildren = await tx
        .select({ id: children.id })
        .from(children)
        .where(eq(children.familyId, request.parent!.familyId));
      for (const child of familyChildren) {
        const current = await tx
          .select({
            id: childItems.id,
            interactiveId: childItems.interactiveId,
            position: childItems.position,
          })
          .from(childItems)
          .where(eq(childItems.childId, child.id))
          .orderBy(asc(childItems.position));
        const alreadyFirst = featuredIds.every(
          (id, index) => current[index]?.interactiveId === id && current[index]?.position === index,
        );
        if (alreadyFirst) continue;

        // Move every current row out of the target range first, so position updates never
        // collide with the unique (child, position) index while we rebuild the ordered list.
        const maxPosition = Math.max(0, ...current.map((item) => item.position));
        const offset = maxPosition + current.length + featuredIds.length + 1;
        await tx
          .update(childItems)
          .set({ position: sql`${childItems.position} + ${offset}` })
          .where(eq(childItems.childId, child.id));

        const currentByInteractiveId = new Map(
          current.flatMap((item) =>
            item.interactiveId ? [[item.interactiveId, item] as const] : [],
          ),
        );
        const featuredSet = new Set(featuredIds);
        const featuredRows: { id: string }[] = [];
        let temporaryPosition = maxPosition + offset + 1;
        for (const interactiveId of featuredIds) {
          const existing = currentByInteractiveId.get(interactiveId);
          if (existing) {
            featuredRows.push({ id: existing.id });
          } else {
            const [inserted] = await tx
              .insert(childItems)
              .values({
                childId: child.id,
                kind: 'interactive',
                interactiveId,
                position: temporaryPosition++,
              })
              .returning({ id: childItems.id });
            if (inserted) featuredRows.push(inserted);
          }
        }

        const existingItems = current.filter(
          (item) => !item.interactiveId || !featuredSet.has(item.interactiveId),
        );
        for (const [position, item] of [...featuredRows, ...existingItems].entries()) {
          await tx.update(childItems).set({ position }).where(eq(childItems.id, item.id));
        }
      }

      return imported;
    });
    return { added: added.length };
  });

  app.post('/api/parent/games', { preHandler }, async (request, reply): Promise<Game> => {
    const body = parse(gameInput, request.body);
    const { kind, ...params } = body.spec;
    const id = await db.transaction(async (tx) => {
      await assertImages(tx, gameImageIds(body.spec));
      const [row] = await tx
        .insert(interactives)
        .values({ title: body.title, category: body.category, kind, params })
        .returning({ id: interactives.id });
      await syncChildItems(tx, 'interactive', row!.id, body.childIds, request.parent!.familyId);
      return row!.id;
    });
    reply.code(201);
    return one(id, request.parent!.familyId);
  });

  app.put('/api/parent/games/:id', { preHandler }, async (request): Promise<Game> => {
    const id = idFrom(request.params);
    const body = parse(gameInput, request.body);
    if (!request.parent!.isAdmin) {
      await assignOnly(db, 'interactive', id, body.childIds, request.parent!.familyId);
      return one(id, request.parent!.familyId);
    }
    const { kind, ...params } = body.spec;
    await db.transaction(async (tx) => {
      await assertImages(tx, gameImageIds(body.spec));
      const [row] = await tx
        .update(interactives)
        .set({ title: body.title, category: body.category, kind, params })
        .where(eq(interactives.id, id))
        .returning({ id: interactives.id });
      if (!row) throw notFound('игра не найдена');
      await syncChildItems(tx, 'interactive', id, body.childIds, request.parent!.familyId);
    });
    return one(id, request.parent!.familyId);
  });

  app.delete('/api/parent/games/:id', { preHandler }, async (request, reply) => {
    const id = idFrom(request.params);
    const [row] = await db
      .delete(interactives)
      .where(eq(interactives.id, id))
      .returning({ id: interactives.id });
    if (!row) throw notFound('игра не найдена');
    return reply.code(204).send();
  });
}
