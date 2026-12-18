import { BadRequestException, Injectable } from '@nestjs/common';
import { ConnectionStatus, Prisma, Visibility } from '@prisma/client';
import { Buffer } from 'node:buffer';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { SearchPeopleDto } from './dto/search-people.dto.js';

type SearchCursor = {
  score: number;
  name: string;
  id: string;
};

type SearchResult = {
  id: string;
  name: string;
  userType: string;
  bio: string | null;
  field: string | null;
  role: string | null;
  location: string | null;
  avatarUrl: string | null;
  levelNumber: number;
  levelName: string;
  score: number;
  normalizedName: string;
};

function formatUserType(userType: string) {
  return userType
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async searchPeople(viewerId: string, query: SearchPeopleDto) {
    const normalizedQuery = query.q?.trim().replace(/\s+/g, ' ') ?? '';
    const terms = normalizedQuery ? normalizedQuery.split(' ').slice(0, 8) : [];
    const limit = query.limit ?? 20;
    const cursor = query.cursor
      ? this.decodeCursor(query.cursor)
      : undefined;
    const termMatchSql = (term: string) => {
      const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
      return Prisma.sql`(
        u."name" ILIKE ${pattern} ESCAPE E'\\\\'
        OR COALESCE(u."role", '') ILIKE ${pattern} ESCAPE E'\\\\'
        OR COALESCE(u."field", '') ILIKE ${pattern} ESCAPE E'\\\\'
        OR COALESCE(u."bio", '') ILIKE ${pattern} ESCAPE E'\\\\'
        OR EXISTS (
          SELECT 1
          FROM "UserSkill" us
          JOIN "Skill" s ON s."id" = us."skillId"
          WHERE us."userId" = u."id"
            AND s."name" ILIKE ${pattern} ESCAPE E'\\\\'
        )
      )`;
    };
    const termsMatch = terms.length
      ? Prisma.join(terms.map(termMatchSql), ' AND ')
      : Prisma.sql`TRUE`;
    const matchedTermScore = terms.length
      ? Prisma.join(
          terms.map(
            (term) =>
              Prisma.sql`CASE WHEN ${termMatchSql(term)} THEN 1 ELSE 0 END`,
          ),
          ' + ',
        )
      : Prisma.sql`0`;
    const locationFilter = query.location
      ? Prisma.sql`AND u."locationVisible" = TRUE
          AND u."location" ILIKE ${`%${query.location.replace(/[\\%_]/g, '\\$&')}%`} ESCAPE E'\\\\'`
      : Prisma.empty;
    const userTypeFilter = query.userType
      ? Prisma.sql`AND u."userType" = ${query.userType}::"UserType"`
      : Prisma.empty;
    const cursorFilter = cursor
      ? Prisma.sql`WHERE scored.score < ${cursor.score}
          OR (scored.score = ${cursor.score} AND scored."normalizedName" > ${cursor.name})
          OR (scored.score = ${cursor.score}
            AND scored."normalizedName" = ${cursor.name}
            AND scored.id > ${cursor.id})`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<SearchResult[]>(Prisma.sql`
      WITH scored AS (
        SELECT
          u."id",
          u."name",
          u."userType"::text AS "userType",
          u."bio",
          u."field",
          u."role",
          CASE WHEN u."locationVisible" THEN u."location" ELSE NULL END AS "location",
          COALESCE(u."avatarUrl", u."image") AS "avatarUrl",
          u."levelNumber",
          l."name" AS "levelName",
          lower(u."name") AS "normalizedName",
          (
            CASE
              WHEN ${normalizedQuery} <> '' AND lower(u."name") = lower(${normalizedQuery}) THEN 100
              WHEN ${normalizedQuery} <> '' AND lower(u."name") LIKE lower(${`${normalizedQuery.replace(/[\\%_]/g, '\\$&')}%`}) ESCAPE E'\\\\' THEN 70
              WHEN ${normalizedQuery} <> '' AND lower(u."name") LIKE lower(${`%${normalizedQuery.replace(/[\\%_]/g, '\\$&')}%`}) ESCAPE E'\\\\' THEN 50
              ELSE 0
            END
            + (${matchedTermScore}) * 5
            + (SELECT COUNT(*) * 3
               FROM "UserSkill" their_skill
               WHERE their_skill."userId" = u."id"
                 AND their_skill."skillId" IN (
                   SELECT my_skill."skillId"
                   FROM "UserSkill" my_skill
                   WHERE my_skill."userId" = ${viewerId}
                 ))
            + (SELECT COUNT(*) * 2
               FROM "Connection" their_connection
               WHERE their_connection."status" = ${ConnectionStatus.ACCEPTED}::"ConnectionStatus"
                 AND (their_connection."requesterId" = u."id" OR their_connection."recipientId" = u."id")
                 AND (CASE
                   WHEN their_connection."requesterId" = u."id"
                   THEN their_connection."recipientId"
                   ELSE their_connection."requesterId"
                 END) <> ${viewerId}
                 AND (CASE
                   WHEN their_connection."requesterId" = u."id"
                   THEN their_connection."recipientId"
                   ELSE their_connection."requesterId"
                 END) IN (
                   SELECT CASE
                     WHEN my_connection."requesterId" = ${viewerId}
                     THEN my_connection."recipientId"
                     ELSE my_connection."requesterId"
                   END
                   FROM "Connection" my_connection
                   WHERE my_connection."status" = ${ConnectionStatus.ACCEPTED}::"ConnectionStatus"
                     AND (my_connection."requesterId" = ${viewerId} OR my_connection."recipientId" = ${viewerId})
                 ))
            + ((CASE WHEN COALESCE(u."avatarUrl", u."image") IS NOT NULL THEN 1 ELSE 0 END
              + CASE WHEN u."bio" IS NOT NULL THEN 1 ELSE 0 END
              + CASE WHEN u."role" IS NOT NULL OR u."field" IS NOT NULL THEN 1 ELSE 0 END) * 2)
          ) AS score
        FROM "User" u
        JOIN "Level" l ON l."levelNumber" = u."levelNumber"
        WHERE u."id" <> ${viewerId}
          AND (
            u."profileVisibility" = ${Visibility.PUBLIC}::"Visibility"
            OR (
              u."profileVisibility" = ${Visibility.CONNECTIONS_ONLY}::"Visibility"
              AND EXISTS (
                SELECT 1 FROM "Connection" visible_connection
                WHERE visible_connection."status" = ${ConnectionStatus.ACCEPTED}::"ConnectionStatus"
                  AND (
                    (visible_connection."requesterId" = u."id" AND visible_connection."recipientId" = ${viewerId})
                    OR (visible_connection."recipientId" = u."id" AND visible_connection."requesterId" = ${viewerId})
                  )
              )
            )
          )
          AND NOT EXISTS (
            SELECT 1 FROM "Connection" blocked_connection
            WHERE blocked_connection."status" = ${ConnectionStatus.BLOCKED}::"ConnectionStatus"
              AND (
                (blocked_connection."requesterId" = u."id" AND blocked_connection."recipientId" = ${viewerId})
                OR (blocked_connection."recipientId" = u."id" AND blocked_connection."requesterId" = ${viewerId})
              )
          )
          AND (${termsMatch})
          ${locationFilter}
          ${userTypeFilter}
      )
      SELECT scored.*
      FROM scored
      ${cursorFilter}
      ORDER BY scored.score DESC, scored."normalizedName" ASC, scored.id ASC
      LIMIT ${limit + 1}
    `);

    const hasMore = rows.length > limit;
    const pageRows = rows.slice(0, limit);
    const ids = pageRows.map((row) => row.id);
    const [skills, connections] = await Promise.all([
      ids.length
        ? this.prisma.userSkill.findMany({
            where: { userId: { in: ids } },
            select: {
              userId: true,
              yearsExperience: true,
              skill: { select: { id: true, name: true } },
            },
            orderBy: { createdAt: 'asc' },
          })
        : Promise.resolve([]),
      ids.length
        ? this.prisma.connection.findMany({
            where: {
              OR: [
                { requesterId: viewerId, recipientId: { in: ids } },
                { recipientId: viewerId, requesterId: { in: ids } },
              ],
            },
            select: {
              requesterId: true,
              recipientId: true,
              status: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const skillsByUser = new Map<string, typeof skills>();
    for (const skill of skills) {
      const userSkills = skillsByUser.get(skill.userId) ?? [];
      userSkills.push(skill);
      skillsByUser.set(skill.userId, userSkills);
    }

    const people = pageRows.map((row) => ({
      id: row.id,
      name: row.name,
      designation: row.role || row.field || formatUserType(row.userType),
      userType: row.userType,
      description: row.bio || 'Bio not provided.',
      avatarUrl: row.avatarUrl,
      location: row.location,
      level: row.levelNumber,
      levelName: row.levelName,
      initials: row.name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('') || 'M',
      skillDetails: (skillsByUser.get(row.id) ?? []).map((item) => ({
        id: item.skill.id,
        name: item.skill.name,
        yearsExperience:
          item.yearsExperience === null
            ? undefined
            : Number(item.yearsExperience),
      })),
      skills: (skillsByUser.get(row.id) ?? []).map((item) => item.skill.name),
      connectionStatus: (() => {
        const connection = connections.find(
          (item) =>
            item.requesterId === row.id || item.recipientId === row.id,
        );
        if (connection?.status === ConnectionStatus.ACCEPTED) return 'accepted';
        if (connection?.status === ConnectionStatus.PENDING) {
          return connection.requesterId === viewerId ? 'sent' : 'received';
        }
        return 'none';
      })(),
    }));

    const lastRow = pageRows.at(-1);
    return {
      people,
      nextCursor:
        hasMore && lastRow
          ? this.encodeCursor({
              score: lastRow.score,
              name: lastRow.normalizedName,
              id: lastRow.id,
            })
          : null,
    };
  }

  private encodeCursor(cursor: SearchCursor) {
    return Buffer.from(JSON.stringify(cursor)).toString('base64url');
  }

  private decodeCursor(value: string): SearchCursor {
    try {
      const parsed: unknown = JSON.parse(
        Buffer.from(value, 'base64url').toString('utf8'),
      );
      if (
        parsed &&
        typeof parsed === 'object' &&
        'score' in parsed &&
        typeof parsed.score === 'number' &&
        Number.isFinite(parsed.score) &&
        'name' in parsed &&
        typeof parsed.name === 'string' &&
        'id' in parsed &&
        typeof parsed.id === 'string'
      ) {
        return { score: parsed.score, name: parsed.name, id: parsed.id };
      }
    } catch {
      // Invalid cursors are reported as a validation error below.
    }
    throw new BadRequestException('Invalid discovery cursor');
  }
}
