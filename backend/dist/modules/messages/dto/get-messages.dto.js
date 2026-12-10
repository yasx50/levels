var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsUUID, Max, Min } from 'class-validator';
export class GetMessagesDto {
    limit = 20;
    cursor;
}
__decorate([
    ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 }),
    IsOptional(),
    Transform(({ value }) => (value === undefined ? 20 : Number(value))),
    Min(1),
    Max(50),
    __metadata("design:type", Number)
], GetMessagesDto.prototype, "limit", void 0);
__decorate([
    ApiPropertyOptional({ format: 'uuid', description: 'Message ID cursor' }),
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], GetMessagesDto.prototype, "cursor", void 0);
//# sourceMappingURL=get-messages.dto.js.map