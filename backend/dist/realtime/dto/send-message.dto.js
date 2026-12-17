var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsUUID } from 'class-validator';
import { SendMessageDto } from '../../modules/messages/dto/send-message.dto.js';
export class RealtimeSendMessageDto extends SendMessageDto {
    conversationId;
    clientMessageId = '';
}
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], RealtimeSendMessageDto.prototype, "conversationId", void 0);
__decorate([
    IsUUID(),
    __metadata("design:type", String)
], RealtimeSendMessageDto.prototype, "clientMessageId", void 0);
//# sourceMappingURL=send-message.dto.js.map