import { Global, Module } from '@nestjs/common';
import { PrismaService, prisma } from './prisma.service.js';

@Global()
@Module({
  providers: [{ provide: PrismaService, useFactory: () => prisma }],
  exports: [PrismaService],
})
export class PrismaModule {}