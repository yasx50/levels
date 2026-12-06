var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Visibility } from '@prisma/client';
import { IsEnum, IsNotEmpty } from 'class-validator';
export class UpdateProfileVisibilityDto {
    profileVisibility;
}
__decorate([
    IsNotEmpty(),
    IsEnum(Visibility),
    __metadata("design:type", String)
], UpdateProfileVisibilityDto.prototype, "profileVisibility", void 0);
//# sourceMappingURL=update-profile-visibility.dto.js.map