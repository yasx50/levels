var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { UserType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min, } from 'class-validator';
export class SearchPeopleDto {
    q;
    cursor;
    limit = 20;
    location;
    userType;
}
__decorate([
    IsOptional(),
    Transform(({ value }) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], SearchPeopleDto.prototype, "q", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(512),
    __metadata("design:type", String)
], SearchPeopleDto.prototype, "cursor", void 0);
__decorate([
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(50),
    __metadata("design:type", Object)
], SearchPeopleDto.prototype, "limit", void 0);
__decorate([
    IsOptional(),
    Transform(({ value }) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], SearchPeopleDto.prototype, "location", void 0);
__decorate([
    IsOptional(),
    IsEnum(UserType),
    __metadata("design:type", String)
], SearchPeopleDto.prototype, "userType", void 0);
//# sourceMappingURL=search-people.dto.js.map