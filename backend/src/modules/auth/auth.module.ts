import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AuthController } from "./auth.controller.js";
import { BetterAuthGuard } from "./better-auth.guard.js";

@Module({
  controllers: [AuthController],
  providers: [{ provide: APP_GUARD, useClass: BetterAuthGuard }],
})
export class AuthModule {}
