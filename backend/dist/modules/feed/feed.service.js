var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, Injectable } from '@nestjs/common';
import { Buffer } from 'node:buffer';
import { PrismaService } from '../../prisma/prisma.service.js';
let FeedService = class FeedService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getFeed(viewerId, scope = 'for-you', type = 'all', cursorValue, limit = 20) {
        const normalizedLimit = Math.min(Math.max(limit, 1), 50);
        const allowedScopes = ['for-you', 'connections'];
        const allowedTypes = ['all', 'projects', 'achievements'];
        if (!allowedScopes.includes(scope)) {
            throw new BadRequestException('Invalid feed scope');
        }
        if (!allowedTypes.includes(type)) {
            throw new BadRequestException('Invalid feed type');
        }
        const cursor = cursorValue ? this.decodeCursor(cursorValue) : undefined;
        const before = cursor ? { createdAt: { lt: new Date(cursor.createdAt) } } : {};
        const afterCutoff = cursor
            ? { createdAt: { lt: new Date(cursor.createdAt) } }
            : {};
        const [viewerConnections, blocked, viewerSkills] = await Promise.all([
            this.prisma.connection.findMany({
                where: {
                    status: 'ACCEPTED',
                    OR: [{ requesterId: viewerId }, { recipientId: viewerId }],
                },
                select: { requesterId: true, recipientId: true },
            }),
            this.prisma.connection.findMany({
                where: {
                    status: 'BLOCKED',
                    OR: [{ requesterId: viewerId }, { recipientId: viewerId }],
                },
                select: { requesterId: true, recipientId: true },
            }),
            this.prisma.userSkill.findMany({
                where: { userId: viewerId },
                select: { skillId: true },
            }),
        ]);
        const directIds = new Set();
        for (const connection of viewerConnections) {
            directIds.add(connection.requesterId === viewerId
                ? connection.recipientId
                : connection.requesterId);
        }
        const blockedIds = new Set();
        for (const connection of blocked) {
            blockedIds.add(connection.requesterId === viewerId
                ? connection.recipientId
                : connection.requesterId);
        }
        const viewerSkillIds = new Set(viewerSkills.map((item) => item.skillId));
        const evidenceWhere = {
            userId: { not: viewerId },
            user: {
                accountStatus: 'ACTIVE',
                ...(scope === 'connections'
                    ? { id: { in: [...directIds] } }
                    : {}),
            },
            ...afterCutoff,
        };
        if (blockedIds.size)
            evidenceWhere.userId = { notIn: [viewerId, ...blockedIds] };
        if (scope === 'connections')
            evidenceWhere.userId = { in: [...directIds] };
        if (type === 'projects')
            evidenceWhere.type = 'PROJECT';
        if (type === 'achievements') {
            evidenceWhere.type = { in: ['ACHIEVEMENT', 'CERTIFICATE'] };
        }
        const [evidence, skills, acknowledgements, connections] = await Promise.all([
            this.prisma.evidence.findMany({
                where: evidenceWhere,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatarUrl: true,
                            image: true,
                            levelNumber: true,
                            profileVisibility: true,
                        },
                    },
                    userSkill: { include: { skill: true } },
                },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: normalizedLimit * 3,
            }),
            this.prisma.userSkill.findMany({
                where: {
                    userId: { notIn: [viewerId, ...blockedIds] },
                    ...(scope === 'connections' ? { userId: { in: [...directIds] } } : {}),
                    ...before,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatarUrl: true,
                            image: true,
                            levelNumber: true,
                            profileVisibility: true,
                            accountStatus: true,
                        },
                    },
                    skill: true,
                },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: normalizedLimit * 3,
            }),
            this.prisma.acknowledgement.findMany({
                where: {
                    fromUserId: { notIn: [viewerId, ...blockedIds] },
                    toUserId: { notIn: [viewerId, ...blockedIds] },
                    ...(scope === 'connections'
                        ? { fromUserId: { in: [...directIds] } }
                        : {}),
                    ...before,
                },
                include: {
                    fromUser: {
                        select: {
                            id: true,
                            name: true,
                            avatarUrl: true,
                            image: true,
                            levelNumber: true,
                            profileVisibility: true,
                            accountStatus: true,
                        },
                    },
                    toUser: {
                        select: {
                            id: true,
                            name: true,
                            avatarUrl: true,
                            image: true,
                            levelNumber: true,
                        },
                    },
                    skill: true,
                    evidence: true,
                },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: normalizedLimit * 3,
            }),
            scope !== 'connections'
                ? this.prisma.connection.findMany({
                    where: {
                        status: 'ACCEPTED',
                        OR: [
                            { requesterId: { notIn: [viewerId, ...blockedIds] } },
                            { recipientId: { notIn: [viewerId, ...blockedIds] } },
                        ],
                        ...before,
                    },
                    include: {
                        requester: {
                            select: {
                                id: true,
                                name: true,
                                avatarUrl: true,
                                image: true,
                                levelNumber: true,
                                profileVisibility: true,
                                accountStatus: true,
                            },
                        },
                        recipient: {
                            select: {
                                id: true,
                                name: true,
                                avatarUrl: true,
                                image: true,
                                levelNumber: true,
                                profileVisibility: true,
                                accountStatus: true,
                            },
                        },
                    },
                    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                    take: normalizedLimit * 3,
                })
                : Promise.resolve([]),
        ]);
        const allIds = new Set();
        evidence.forEach((item) => allIds.add(item.userId));
        skills.forEach((item) => allIds.add(item.userId));
        acknowledgements.forEach((item) => {
            allIds.add(item.fromUserId);
            allIds.add(item.toUserId);
        });
        connections.forEach((item) => {
            allIds.add(item.requesterId);
            allIds.add(item.recipientId);
        });
        const [candidateSkills, candidateConnections] = await Promise.all([
            this.prisma.userSkill.findMany({
                where: { userId: { in: [...allIds, viewerId] } },
                select: { userId: true, skillId: true },
            }),
            this.prisma.connection.findMany({
                where: {
                    status: 'ACCEPTED',
                    OR: [
                        { requesterId: { in: [...allIds, viewerId] } },
                        { recipientId: { in: [...allIds, viewerId] } },
                    ],
                },
                select: { requesterId: true, recipientId: true },
            }),
        ]);
        const levelNumbers = new Set();
        evidence.forEach((item) => levelNumbers.add(item.user.levelNumber));
        skills.forEach((item) => levelNumbers.add(item.user.levelNumber));
        acknowledgements.forEach((item) => levelNumbers.add(item.fromUser.levelNumber));
        connections.forEach((item) => {
            levelNumbers.add(item.requester.levelNumber);
            levelNumbers.add(item.recipient.levelNumber);
        });
        const fetchedLevels = await this.prisma.level.findMany({
            where: { levelNumber: { in: [...levelNumbers] } },
            select: { levelNumber: true, name: true },
        });
        const levelNames = new Map(fetchedLevels.map((level) => [level.levelNumber, level.name]));
        const skillsByUser = new Map();
        for (const item of candidateSkills) {
            const ids = skillsByUser.get(item.userId) ?? new Set();
            ids.add(item.skillId);
            skillsByUser.set(item.userId, ids);
        }
        const connectionsByUser = new Map();
        for (const item of candidateConnections) {
            const first = connectionsByUser.get(item.requesterId) ?? new Set();
            first.add(item.recipientId);
            connectionsByUser.set(item.requesterId, first);
            const second = connectionsByUser.get(item.recipientId) ?? new Set();
            second.add(item.requesterId);
            connectionsByUser.set(item.recipientId, second);
        }
        const getMutualConnections = (actorId) => {
            return [...(connectionsByUser.get(viewerId) ?? [])].filter((id) => (connectionsByUser.get(actorId) ?? new Set()).has(id)).length;
        };
        const getMutualSkills = (actorId) => [...(skillsByUser.get(viewerId) ?? [])].filter((id) => (skillsByUser.get(actorId) ?? new Set()).has(id)).length;
        const isVisibleProfile = (profile) => profile.accountStatus === undefined || profile.accountStatus === 'ACTIVE'
            ? profile.profileVisibility !== 'PRIVATE'
                && !blockedIds.has(profile.id)
                && (profile.profileVisibility !== 'CONNECTIONS_ONLY' ||
                    directIds.has(profile.id))
            : false;
        const items = [];
        for (const item of evidence) {
            if (!isVisibleProfile(item.user))
                continue;
            if (item.visibility === 'PRIVATE' ||
                (item.visibility === 'CONNECTIONS_ONLY' && !directIds.has(item.userId) && item.userId !== viewerId))
                continue;
            if (type === 'projects' && item.type !== 'PROJECT')
                continue;
            if (type === 'achievements' &&
                item.type !== 'ACHIEVEMENT' &&
                item.type !== 'CERTIFICATE')
                continue;
            const isVerified = item.verificationStatus === 'VERIFIED';
            const activityType = isVerified
                ? 'EVIDENCE_VERIFIED'
                : item.type === 'PROJECT'
                    ? 'PROJECT_CREATED'
                    : item.type === 'ACHIEVEMENT'
                        ? 'ACHIEVEMENT_ADDED'
                        : item.type === 'RESEARCH'
                            ? 'RESEARCH_PUBLISHED'
                            : item.type === 'INTERNSHIP' || item.type === 'JOB'
                                ? 'EXPERIENCE_ADDED'
                                : 'EVIDENCE_ADDED';
            items.push({
                id: `${activityType}:${item.id}`,
                activityType,
                actor: {
                    id: item.user.id,
                    name: item.user.name,
                    avatarUrl: item.user.avatarUrl ?? item.user.image,
                    levelNumber: item.user.levelNumber,
                    levelName: levelNames.get(item.user.levelNumber) ?? null,
                },
                actionText: activityType === 'PROJECT_CREATED'
                    ? 'published a new project.'
                    : activityType === 'ACHIEVEMENT_ADDED'
                        ? 'added a new achievement.'
                        : activityType === 'RESEARCH_PUBLISHED'
                            ? 'published new research.'
                            : activityType === 'EXPERIENCE_ADDED'
                                ? 'added a professional experience.'
                                : activityType === 'EVIDENCE_VERIFIED'
                                    ? 'verified new evidence.'
                                    : 'added new evidence.',
                sourceType: 'EVIDENCE',
                sourceId: item.id,
                createdAt: item.createdAt.toISOString(),
                mutualConnections: getMutualConnections(item.userId),
                mutualSkills: getMutualSkills(item.userId),
                connectedWithViewer: directIds.has(item.userId),
                content: {
                    title: item.title,
                    description: item.description,
                    evidenceType: item.type,
                    organization: item.organization,
                    url: item.url,
                    fileUrl: item.fileUrl,
                    verificationStatus: item.verificationStatus,
                    startDate: item.startDate?.toISOString() ?? null,
                    endDate: item.endDate?.toISOString() ?? null,
                    skill: item.userSkill?.skill?.name ?? null,
                    allowAcknowledgements: item.allowAcknowledgements,
                },
            });
        }
        if (type === 'all') {
            for (const item of skills) {
                if (!isVisibleProfile(item.user))
                    continue;
                items.push({
                    id: `SKILL_ADDED:${item.id}`,
                    activityType: 'SKILL_ADDED',
                    actor: {
                        id: item.user.id,
                        name: item.user.name,
                        avatarUrl: item.user.avatarUrl ?? item.user.image,
                        levelNumber: item.user.levelNumber,
                        levelName: levelNames.get(item.user.levelNumber) ?? null,
                    },
                    actionText: 'added a new skill.',
                    sourceType: 'USER_SKILL',
                    sourceId: item.id,
                    createdAt: item.createdAt.toISOString(),
                    mutualConnections: getMutualConnections(item.userId),
                    mutualSkills: getMutualSkills(item.userId),
                    connectedWithViewer: directIds.has(item.userId),
                    content: {
                        skill: item.skill.name,
                        category: item.skill.category,
                        yearsExperience: item.yearsExperience === null ? null : Number(item.yearsExperience),
                        status: item.status,
                    },
                });
            }
            for (const item of acknowledgements) {
                if (!isVisibleProfile(item.fromUser) ||
                    item.evidence &&
                        (item.evidence.visibility === 'PRIVATE' ||
                            (item.evidence.visibility === 'CONNECTIONS_ONLY' &&
                                !directIds.has(item.toUserId))))
                    continue;
                if (item.evidence && item.evidence.type !== 'PROJECT')
                    continue;
                items.push({
                    id: `PROJECT_ACKNOWLEDGED:${item.id}`,
                    activityType: 'PROJECT_ACKNOWLEDGED',
                    actor: {
                        id: item.fromUser.id,
                        name: item.fromUser.name,
                        avatarUrl: item.fromUser.avatarUrl ?? item.fromUser.image,
                        levelNumber: item.fromUser.levelNumber,
                        levelName: levelNames.get(item.fromUser.levelNumber) ?? null,
                    },
                    actionText: `acknowledged ${item.toUser.name}'s project.`,
                    sourceType: 'ACKNOWLEDGEMENT',
                    sourceId: item.id,
                    createdAt: item.createdAt.toISOString(),
                    mutualConnections: getMutualConnections(item.fromUserId),
                    mutualSkills: getMutualSkills(item.fromUserId),
                    connectedWithViewer: directIds.has(item.fromUserId),
                    content: {
                        reason: item.reason,
                        skill: item.skill.name,
                        evidenceId: item.evidence?.id ?? null,
                        projectTitle: item.evidence?.title ?? null,
                    },
                    secondaryActor: {
                        id: item.toUser.id,
                        name: item.toUser.name,
                        avatarUrl: item.toUser.avatarUrl ?? item.toUser.image,
                    },
                });
            }
            for (const item of connections) {
                if (!isVisibleProfile(item.requester) ||
                    !isVisibleProfile(item.recipient))
                    continue;
                items.push({
                    id: `CONNECTION_CREATED:${item.id}`,
                    activityType: 'CONNECTION_CREATED',
                    actor: {
                        id: item.requester.id,
                        name: item.requester.name,
                        avatarUrl: item.requester.avatarUrl ?? item.requester.image,
                        levelNumber: item.requester.levelNumber,
                        levelName: levelNames.get(item.requester.levelNumber) ?? null,
                    },
                    actionText: `and ${item.recipient.name} are now connected.`,
                    sourceType: 'CONNECTION',
                    sourceId: item.id,
                    createdAt: item.createdAt.toISOString(),
                    mutualConnections: getMutualConnections(item.requesterId),
                    mutualSkills: getMutualSkills(item.requesterId),
                    connectedWithViewer: directIds.has(item.requesterId),
                    content: {},
                    secondaryActor: {
                        id: item.recipient.id,
                        name: item.recipient.name,
                        avatarUrl: item.recipient.avatarUrl ?? item.recipient.image,
                    },
                });
            }
        }
        items.sort((a, b) => {
            const time = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            return time !== 0 ? time : b.id.localeCompare(a.id);
        });
        const page = cursor
            ? items.filter((item) => {
                const time = new Date(item.createdAt).getTime();
                const cursorTime = new Date(cursor.createdAt).getTime();
                return time < cursorTime ||
                    (time === cursorTime && item.id.localeCompare(cursor.id) < 0);
            })
            : items;
        const hasMore = page.length > normalizedLimit;
        const pageItems = page.slice(0, normalizedLimit);
        const last = pageItems.at(-1);
        return {
            items: pageItems,
            nextCursor: hasMore && last
                ? this.encodeCursor({ createdAt: last.createdAt, id: last.id })
                : null,
        };
    }
    encodeCursor(cursor) {
        return Buffer.from(JSON.stringify(cursor)).toString('base64');
    }
    decodeCursor(value) {
        try {
            const parsed = JSON.parse(Buffer.from(value, 'base64').toString('utf8'));
            if (!parsed.createdAt || !parsed.id)
                throw new Error();
            return parsed;
        }
        catch {
            throw new BadRequestException('Invalid feed cursor');
        }
    }
};
FeedService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], FeedService);
export { FeedService };
//# sourceMappingURL=feed.service.js.map