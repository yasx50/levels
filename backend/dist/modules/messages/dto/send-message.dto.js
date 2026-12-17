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
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, IsString, IsUUID, MaxLength, ValidateIf, } from 'class-validator';
export class SendMessageDto {
    content;
    sharedProfileId;
    attachmentIds;
    clientMessageId;
}
__decorate([
    ApiPropertyOptional({ maxLength: 5000 }),
    IsOptional(),
    IsString(),
    MaxLength(5000),
    ValidateIf((_object, value) => typeof value === 'string'),
    __metadata("design:type", String)
], SendMessageDto.prototype, "content", void 0);
__decorate([
    ApiPropertyOptional({ format: 'uuid' }),
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], SendMessageDto.prototype, "sharedProfileId", void 0);
__decorate([
    ApiPropertyOptional({ type: [String], maxItems: 5, format: 'uuid' }),
    IsOptional(),
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(5),
    IsUUID('4', { each: true }),
    __metadata("design:type", Array)
], SendMessageDto.prototype, "attachmentIds", void 0);
__decorate([
    ApiPropertyOptional({ format: 'uuid' }),
    IsOptional(),
    IsUUID(),
    __metadata("design:type", String)
], SendMessageDto.prototype, "clientMessageId", void 0);
//# sourceMappingURL=send-message.dto.js.map