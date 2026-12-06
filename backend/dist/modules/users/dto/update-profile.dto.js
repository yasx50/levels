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
import { IsBoolean, IsEnum, IsString, MaxLength, ValidateIf, } from 'class-validator';
export class UpdateProfileDto {
    name;
    bio;
    field;
    role;
    location;
    locationVisible;
    availability;
    userType;
    avatarUrl;
}
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "name", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined && value !== null),
    IsString(),
    MaxLength(300),
    __metadata("design:type", Object)
], UpdateProfileDto.prototype, "bio", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined && value !== null),
    IsString(),
    MaxLength(100),
    __metadata("design:type", Object)
], UpdateProfileDto.prototype, "field", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined && value !== null),
    IsString(),
    MaxLength(100),
    __metadata("design:type", Object)
], UpdateProfileDto.prototype, "role", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined && value !== null),
    IsString(),
    MaxLength(200),
    __metadata("design:type", Object)
], UpdateProfileDto.prototype, "location", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsBoolean(),
    __metadata("design:type", Boolean)
], UpdateProfileDto.prototype, "locationVisible", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined && value !== null),
    IsString(),
    MaxLength(100),
    __metadata("design:type", Object)
], UpdateProfileDto.prototype, "availability", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined),
    IsEnum(UserType),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "userType", void 0);
__decorate([
    ValidateIf((_object, value) => value !== undefined && value !== null),
    IsString(),
    MaxLength(2048),
    __metadata("design:type", Object)
], UpdateProfileDto.prototype, "avatarUrl", void 0);
//# sourceMappingURL=update-profile.dto.js.map