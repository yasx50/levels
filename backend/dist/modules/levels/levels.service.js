var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, Injectable, NotFoundException, } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SEN_LEVELS } from '../../config/levels.config.js';
import { PrismaService } from '../../prisma/prisma.service.js';
const PROGRESSION_ORDER = [12, 11, 10, 8, 7, 5, 4, 2, 1];
export const sat = (x, k) => x <= 0 ? 0 : (100 * x) / (x + k);
let LevelsService = class LevelsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async onModuleInit() {
        for (const level of SEN_LEVELS) {
            await this.prisma.level.upsert({
                where: { levelNumber: level.levelNumber },
                update: { name: level.name, scoreThreshold: level.threshold, description: level.description },
                create: { levelNumber: level.levelNumber, name: level.name, scoreThreshold: level.threshold, description: level.description },
            });
        }
    }
    async getAllLevels() {
        return this.prisma.level.findMany({
            where: { levelNumber: { in: [...PROGRESSION_ORDER] } },
            orderBy: { levelNumber: 'desc' },
        });
    }
    async getUserLevel(userId) {
        const progress = await this.getProgress(userId);
        return progress;
    }
    async getProgress(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { level: true },
        });
        if (!user)
            throw new NotFoundException('User not found');
        const breakdown = await this.calculatePillars(userId);
        const score = this.calculateOverallScore(breakdown);
        const currentLevel = this.normalizeLegacyLevel(user.levelNumber);
        const nextLevel = this.getNextTarget(currentLevel);
        const target = nextLevel ? SEN_LEVELS.find((item) => item.levelNumber === nextLevel) : undefined;
        await this.prisma.user.update({ where: { id: userId }, data: { score: new Prisma.Decimal(score.toFixed(2)) } });
        if (!target) {
            return this.formatProgress(userId, user, breakdown, score, currentLevel, null);
        }
        const requirementResult = await this.checkRequirements(userId, target, breakdown);
        const scoreProgress = target.threshold > 0
            ? Math.max(0, Math.min(100, (score / target.threshold) * 100))
            : 100;
        const requirementCount = requirementResult.completed.length + requirementResult.missing.length;
        const requirementsProgress = requirementCount
            ? (requirementResult.completed.length / requirementCount) * 100
            : 100;
        const progress = Math.max(0, Math.min(scoreProgress, requirementsProgress));
        const mostImportantMissing = this.getMostImportantMissing(requirementResult.missing);
        return {
            userId,
            currentLevel,
            currentLevelName: targetLevelName(currentLevel),
            score: this.round(score),
            nextLevel: target.levelNumber,
            nextLevelName: target.name,
            targetScore: target.threshold,
            progress: this.round(progress),
            scoreProgress: this.round(scoreProgress),
            requirementsProgress: this.round(requirementsProgress),
            requirements: requirementResult,
            primaryMissingRequirement: mostImportantMissing,
            breakdown,
            levelHistory: await this.getHistory(userId),
        };
    }
    async getHistory(userId) {
        return this.prisma.levelHistory.findMany({
            where: { userId },
            include: { level: true },
            orderBy: { achievedAt: 'desc' },
        });
    }
    async getBreakdown(userId) {
        const progress = await this.getProgress(userId);
        return { ...progress.breakdown, score: progress.score };
    }
    async recalculateUserLevel(userId) {
        return this.tryLevelUp(userId);
    }
    async tryLevelUp(userId) {
        return this.prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: userId },
                include: { level: true },
            });
            if (!user)
                throw new NotFoundException('User not found');
            if (user.accountStatus === 'SUSPENDED') {
                throw new BadRequestException('Suspended accounts cannot change SEN levels');
            }
            const breakdown = await this.calculatePillars(userId, tx);
            const score = this.calculateOverallScore(breakdown);
            const currentLevel = this.normalizeLegacyLevel(user.levelNumber);
            const nextLevel = this.getNextTarget(currentLevel);
            let levelChanged = false;
            if (nextLevel) {
                const target = SEN_LEVELS.find((item) => item.levelNumber === nextLevel);
                const requirementResult = await this.checkRequirements(userId, target, breakdown, tx);
                const eligible = score >= target.threshold &&
                    requirementResult.missing.length === 0 &&
                    (target.levelNumber !== 1 || user.levelReviewStatus === 'APPROVED');
                if (eligible) {
                    const cooldownMs = target.levelNumber >= 11
                        ? 24 * 60 * 60 * 1000
                        : target.levelNumber === 10
                            ? 24 * 60 * 60 * 1000
                            : 7 * 24 * 60 * 60 * 1000;
                    if (user.lastLevelUpAt && Date.now() - user.lastLevelUpAt.getTime() < cooldownMs) {
                        return this.buildRecalculationResult(userId, user.levelNumber, score, breakdown, false);
                    }
                    await tx.$executeRaw `SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
                    const updated = await tx.user.updateMany({
                        where: { id: userId, levelNumber: user.levelNumber },
                        data: {
                            levelNumber: target.levelNumber,
                            score: new Prisma.Decimal(score.toFixed(2)),
                            lastLevelUpAt: new Date(),
                            levelReviewStatus: target.levelNumber === 1 ? 'APPROVED' : 'NOT_REQUIRED',
                        },
                    });
                    if (updated.count === 1) {
                        await tx.levelHistory.create({
                            data: {
                                userId,
                                previousLevelNumber: currentLevel,
                                levelNumber: target.levelNumber,
                                scoreAtTime: new Prisma.Decimal(score.toFixed(2)),
                                reason: 'SEN score and requirement eligibility',
                            },
                        });
                        levelChanged = true;
                    }
                }
            }
            await tx.user.update({ where: { id: userId }, data: { score: new Prisma.Decimal(score.toFixed(2)) } });
            return this.buildRecalculationResult(userId, levelChanged ? nextLevel : user.levelNumber, score, breakdown, levelChanged, user.levelNumber);
        });
    }
    async reviewForLevelOne(userId, adminId) {
        const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
        if (!user)
            throw new NotFoundException('User not found');
        await this.prisma.user.update({
            where: { id: userId },
            data: { levelReviewStatus: 'PENDING', manualTrustReviewedById: adminId },
        });
        return { userId, levelReviewStatus: 'PENDING' };
    }
    async approveLevelOne(userId, adminId) {
        const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
        if (!user)
            throw new NotFoundException('User not found');
        await this.prisma.user.update({
            where: { id: userId },
            data: {
                levelReviewStatus: 'APPROVED',
                manualTrustApprovedAt: new Date(),
                manualTrustReviewedById: adminId,
            },
        });
        return this.tryLevelUp(userId);
    }
    async revokeLevelOne(userId, adminId) {
        await this.prisma.user.update({
            where: { id: userId },
            data: {
                levelReviewStatus: 'REJECTED',
                manualTrustApprovedAt: null,
                manualTrustReviewedById: adminId,
            },
        });
        return { userId, levelReviewStatus: 'REJECTED' };
    }
    async fraudDemote(userId, adminId, reason) {
        if (!reason.trim())
            throw new BadRequestException('A fraud review reason is required');
        return this.prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, levelNumber: true } });
            if (!user)
                throw new NotFoundException('User not found');
            await tx.user.update({
                where: { id: userId },
                data: { levelReviewStatus: 'REJECTED', manualTrustReviewedById: adminId },
            });
            await tx.levelHistory.create({
                data: {
                    userId,
                    previousLevelNumber: user.levelNumber,
                    levelNumber: user.levelNumber,
                    scoreAtTime: await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { score: true } }).then((row) => row.score),
                    reason: `Administrative fraud review: ${reason.trim()}`,
                },
            });
            return { userId, demoted: false, requiresManualAction: true };
        });
    }
    normalizeLegacyLevel(levelNumber) {
        if (levelNumber === 14 || levelNumber === 13 || levelNumber === 9 || levelNumber === 6 || levelNumber === 3)
            return 12;
        return levelNumber;
    }
    getNextTarget(currentLevel) {
        const index = PROGRESSION_ORDER.indexOf(currentLevel);
        if (index < 0)
            return 12;
        return index < PROGRESSION_ORDER.length - 1 ? PROGRESSION_ORDER[index + 1] : null;
    }
    async calculatePillars(userId, tx = this.prisma) {
        const user = await tx.user.findUnique({
            where: { id: userId },
            include: {
                skills: { select: { id: true } },
                evidence: {
                    select: {
                        id: true, type: true, title: true, description: true, url: true,
                        verificationStatus: true, createdAt: true,
                    },
                    orderBy: { createdAt: 'asc' },
                },
                acknowledgementsReceived: {
                    select: {
                        id: true, evidenceId: true, createdAt: true, fromUserId: true,
                        fromUser: { select: { id: true, trustScore: true, levelNumber: true, accountStatus: true } },
                        evidence: { select: { type: true } },
                    },
                },
                acknowledgementsGiven: {
                    select: { id: true, toUserId: true, createdAt: true },
                },
                connectionsSent: { select: { id: true, requesterId: true, recipientId: true, status: true } },
                connectionsReceived: { select: { id: true, requesterId: true, recipientId: true, status: true } },
                conversationsAsA: { select: { id: true, userBId: true, messages: { select: { id: true } } } },
                conversationsAsB: { select: { id: true, userAId: true, messages: { select: { id: true } } } },
                messagesSent: { select: { sentAt: true } },
            },
        });
        if (!user)
            throw new NotFoundException('User not found');
        const projectEvidence = user.evidence.filter((item) => item.type === 'PROJECT').slice(0, 12);
        let projectDepthPts = 0;
        for (const project of projectEvidence) {
            const distinctAckGivers = new Set(user.acknowledgementsReceived
                .filter((ack) => ack.evidenceId === project.id)
                .map((ack) => ack.fromUserId)).size;
            if (project.verificationStatus === 'VERIFIED' || distinctAckGivers >= 2)
                projectDepthPts += 3;
            else if ((project.description?.trim() || project.url?.trim()))
                projectDepthPts += 2;
            else
                projectDepthPts += 1;
        }
        let weightedAcks = 0;
        for (const ack of user.acknowledgementsReceived) {
            if (ack.fromUser.accountStatus === 'SUSPENDED')
                continue;
            const trust = Math.max(0.2, Math.min(1, Number(ack.fromUser.trustScore)));
            const giverLevel = this.normalizeLegacyLevel(ack.fromUser.levelNumber);
            const levelFactor = 1 + ((12 - giverLevel) / 11) * 0.5;
            const projectBonus = ack.evidence?.type === 'PROJECT' ? 1.3 : 1;
            let reciprocal = false;
            if (ack.evidenceId) {
                const reverse = await tx.acknowledgement.findFirst({
                    where: {
                        fromUserId: userId,
                        toUserId: ack.fromUserId,
                        createdAt: { gte: new Date(ack.createdAt.getTime() - 7 * 24 * 60 * 60 * 1000), lte: new Date(ack.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000) },
                    },
                    select: { id: true },
                });
                reciprocal = Boolean(reverse);
            }
            else {
                const reverse = await tx.acknowledgement.findFirst({
                    where: {
                        fromUserId: userId,
                        toUserId: ack.fromUserId,
                        createdAt: { gte: new Date(ack.createdAt.getTime() - 7 * 24 * 60 * 60 * 1000), lte: new Date(ack.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000) },
                    },
                    select: { id: true },
                });
                reciprocal = Boolean(reverse);
            }
            weightedAcks += trust * levelFactor * projectBonus * (reciprocal ? 0.5 : 1);
        }
        const accepted = [...user.connectionsSent, ...user.connectionsReceived].filter((connection) => connection.status === 'ACCEPTED');
        const uniqueConnections = new Map();
        for (const connection of accepted) {
            const otherId = connection.requesterId === userId ? connection.recipientId : connection.requesterId;
            if (otherId !== userId)
                uniqueConnections.set(otherId, connection);
        }
        const first250 = [...uniqueConnections.entries()].slice(0, 250);
        let effectiveConnections = 0;
        for (const [otherId] of first250) {
            const hasMessage = user.conversationsAsA.some((conversation) => conversation.userBId === otherId && conversation.messages.length > 0)
                || user.conversationsAsB.some((conversation) => conversation.userAId === otherId && conversation.messages.length > 0);
            effectiveConnections += hasMessage ? 1 : 0.5;
        }
        let evidencePts = 0;
        let certificatesSeen = 0;
        for (const evidence of user.evidence) {
            let points = 0;
            if (evidence.type === 'CERTIFICATE') {
                if (certificatesSeen >= 5)
                    continue;
                certificatesSeen += 1;
                points = 1;
            }
            else if (evidence.type === 'PORTFOLIO')
                points = 2;
            else if (evidence.type === 'ACHIEVEMENT')
                points = 5;
            else if (evidence.type === 'RESEARCH')
                points = 6;
            else if (evidence.type === 'INTERNSHIP')
                points = 6;
            else if (evidence.type === 'JOB')
                points = 6;
            if (evidence.verificationStatus === 'VERIFIED')
                points *= 1.5;
            evidencePts += points;
        }
        let profileCompleteness = 0;
        if (user.image || user.avatarUrl)
            profileCompleteness += 1;
        if (user.bio?.trim())
            profileCompleteness += 1;
        if (user.skills.length > 0)
            profileCompleteness += 1;
        if (user.field?.trim())
            profileCompleteness += 1;
        const activeDates = new Set();
        const cutoff = new Date();
        cutoff.setUTCDate(cutoff.getUTCDate() - 84);
        for (const evidence of user.evidence)
            if (evidence.createdAt >= cutoff)
                activeDates.add(this.weekKey(evidence.createdAt));
        for (const ack of user.acknowledgementsReceived)
            if (ack.createdAt >= cutoff)
                activeDates.add(this.weekKey(ack.createdAt));
        for (const ack of user.acknowledgementsGiven)
            if (ack.createdAt >= cutoff)
                activeDates.add(this.weekKey(ack.createdAt));
        for (const message of user.messagesSent)
            if (message.sentAt >= cutoff)
                activeDates.add(this.weekKey(message.sentAt));
        for (const connection of accepted)
            if (connection.requesterId === userId || connection.recipientId === userId) {
                const respondedAt = await tx.connection.findUnique({ where: { id: connection.id }, select: { respondedAt: true } });
                if (respondedAt?.respondedAt && respondedAt.respondedAt >= cutoff)
                    activeDates.add(this.weekKey(respondedAt.respondedAt));
            }
        const activityPts = profileCompleteness + activeDates.size;
        const projectPillar = sat(projectDepthPts, 5);
        const ackPillar = sat(weightedAcks, 15);
        const connectionPillar = sat(effectiveConnections, 40);
        const evidencePillar = sat(evidencePts, 20);
        const activityPillar = sat(activityPts, 8);
        return {
            projectDepthPts,
            weightedAcks,
            effectiveConnections,
            evidencePts,
            activityPts,
            pillars: {
                projects: projectPillar,
                acknowledgements: ackPillar,
                connections: connectionPillar,
                evidence: evidencePillar,
                activity: activityPillar,
            },
        };
    }
    calculateOverallScore(breakdown) {
        return 0.30 * breakdown.pillars.projects +
            0.30 * breakdown.pillars.acknowledgements +
            0.15 * breakdown.pillars.connections +
            0.15 * breakdown.pillars.evidence +
            0.10 * breakdown.pillars.activity;
    }
    async checkRequirements(userId, target, breakdown, tx = this.prisma) {
        const user = await tx.user.findUnique({
            where: { id: userId },
            include: {
                skills: true,
                evidence: { select: { id: true, type: true, description: true, url: true, verificationStatus: true } },
                acknowledgementsReceived: {
                    where: { fromUser: { accountStatus: 'ACTIVE' } },
                    select: { id: true, evidenceId: true, fromUserId: true, fromUser: { select: { levelNumber: true } }, evidence: { select: { type: true } } },
                },
                connectionsSent: { where: { status: 'ACCEPTED' }, select: { recipientId: true } },
                connectionsReceived: { where: { status: 'ACCEPTED' }, select: { requesterId: true } },
            },
        });
        if (!user)
            throw new NotFoundException('User not found');
        const projects = user.evidence.filter((item) => item.type === 'PROJECT');
        const projectLinks = projects.filter((project) => Boolean(project.description?.trim() && project.url?.trim()) || Boolean(project.url?.trim())).length;
        const validatedProjects = projects.filter((project) => {
            const givers = new Set(user.acknowledgementsReceived.filter((ack) => ack.evidenceId === project.id).map((ack) => ack.fromUserId)).size;
            return project.verificationStatus === 'VERIFIED' || givers >= 2;
        }).length;
        const ackGivers = new Set(user.acknowledgementsReceived.map((ack) => ack.fromUserId)).size;
        const higherLevelGivers = new Set(user.acknowledgementsReceived
            .filter((ack) => this.normalizeLegacyLevel(ack.fromUser.levelNumber) < target.levelNumber)
            .map((ack) => ack.fromUserId)).size;
        const connectionIds = new Set([
            ...user.connectionsSent.map((connection) => connection.recipientId),
            ...user.connectionsReceived.map((connection) => connection.requesterId),
        ]);
        const accountAgeDays = Math.floor((Date.now() - user.createdAt.getTime()) / (24 * 60 * 60 * 1000));
        const completed = [];
        const missing = [];
        const requirements = target.requirements;
        this.requirementCheck(requirements.skills, user.skills.length, 'skills', 'skills', completed, missing);
        this.requirementCheck(requirements.field, user.field?.trim() ? 1 : 0, 'field', 'field of interest', completed, missing);
        this.requirementCheck(requirements.profilePhoto, user.image || user.avatarUrl ? 1 : 0, 'profilePhoto', 'profile photo', completed, missing);
        this.requirementCheck(requirements.projectLinks, projectLinks, 'projectLinks', 'project with a link', completed, missing);
        this.requirementCheck(requirements.projects, projects.length, 'projects', 'projects', completed, missing);
        this.requirementCheck(requirements.validatedProjects, validatedProjects, 'validatedProjects', 'validated projects', completed, missing);
        this.requirementCheck(requirements.ackGivers, ackGivers, 'ackGivers', 'distinct acknowledgement givers', completed, missing);
        this.requirementCheck(requirements.higherLevelGivers, higherLevelGivers, 'higherLevelGivers', 'higher-level acknowledgement givers', completed, missing);
        this.requirementCheck(requirements.connections, connectionIds.size, 'connections', 'connections', completed, missing);
        this.requirementCheck(requirements.accountAge, accountAgeDays, 'accountAge', 'days of account age', completed, missing);
        if (requirements.manualTrustReview) {
            if (user.levelReviewStatus === 'APPROVED') {
                completed.push('manual trust review approved');
            }
            else {
                missing.push({ key: 'manualTrustReview', label: 'manual trust review approval', estimatedRemaining: null });
            }
        }
        return {
            completed,
            missing,
        };
    }
    requirementCheck(requirement, actual, key, label, completed, missing) {
        if (requirement === undefined)
            return;
        const required = typeof requirement === 'number' ? requirement : 1;
        if (actual >= required)
            completed.push(`${required} ${label}`);
        else
            missing.push({ key, label, estimatedRemaining: required - actual });
    }
    getMostImportantMissing(missing) {
        const priority = ['projects', 'ackGivers', 'validatedProjects', 'higherLevelGivers', 'connections', 'skills', 'field', 'profilePhoto', 'projectLinks', 'manualTrustReview', 'accountAge'];
        const item = [...missing].sort((a, b) => priority.indexOf(a.key) - priority.indexOf(b.key))[0];
        if (!item)
            return null;
        if (item.estimatedRemaining === null)
            return 'Complete the required manual trust review.';
        if (item.key === 'accountAge')
            return `Your account needs ${item.estimatedRemaining} more ${item.estimatedRemaining === 1 ? 'day' : 'days'} of activity age.`;
        if (item.key === 'projects')
            return `Add ${item.estimatedRemaining} more ${item.estimatedRemaining === 1 ? 'project' : 'projects'} to progress.`;
        if (item.key === 'validatedProjects')
            return `Validate ${item.estimatedRemaining} more ${item.estimatedRemaining === 1 ? 'project' : 'projects'} to progress.`;
        if (item.key === 'ackGivers')
            return `Get acknowledged by ${item.estimatedRemaining} more ${item.estimatedRemaining === 1 ? 'person' : 'people'} to progress.`;
        if (item.key === 'higherLevelGivers')
            return `Get acknowledged by ${item.estimatedRemaining} more higher-level ${item.estimatedRemaining === 1 ? 'person' : 'people'} to progress.`;
        if (item.key === 'connections')
            return `Connect with ${item.estimatedRemaining} more ${item.estimatedRemaining === 1 ? 'person' : 'people'} to progress.`;
        if (item.key === 'skills')
            return `Add ${item.estimatedRemaining} more ${item.estimatedRemaining === 1 ? 'skill' : 'skills'} to progress.`;
        if (item.key === 'projectLinks')
            return `Add a link to ${item.estimatedRemaining} more project to progress.`;
        return `Complete ${item.label}.`;
    }
    weekKey(date) {
        const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        copy.setUTCDate(copy.getUTCDate() - copy.getUTCDay());
        return copy.toISOString().slice(0, 10);
    }
    round(value) {
        return Number(value.toFixed(2));
    }
    async buildRecalculationResult(userId, currentLevel, score, breakdown, levelChanged, previousLevel) {
        const level = SEN_LEVELS.find((item) => item.levelNumber === this.normalizeLegacyLevel(currentLevel));
        return {
            userId,
            score: this.round(score),
            previousLevel: previousLevel ? this.normalizeLegacyLevel(previousLevel) : undefined,
            currentLevel: this.normalizeLegacyLevel(currentLevel),
            levelName: level?.name ?? 'SEN Level',
            levelChanged,
            breakdown,
        };
    }
    async formatProgress(userId, user, breakdown, score, currentLevel, target) {
        return {
            userId,
            currentLevel,
            currentLevelName: targetLevelName(currentLevel),
            score: this.round(score),
            nextLevel: null,
            nextLevelName: null,
            targetScore: null,
            progress: 100,
            scoreProgress: 100,
            requirementsProgress: 100,
            requirements: { completed: ['Highest SEN level'], missing: [] },
            primaryMissingRequirement: null,
            breakdown,
            levelHistory: await this.getHistory(userId),
        };
    }
};
LevelsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], LevelsService);
export { LevelsService };
function targetLevelName(levelNumber) {
    return SEN_LEVELS.find((level) => level.levelNumber === levelNumber)?.name ?? 'SEN Level';
}
//# sourceMappingURL=levels.service.js.map