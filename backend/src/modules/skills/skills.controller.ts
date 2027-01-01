import {
  Body,
  Controller,
  Get,
  Post,
} from '@nestjs/common';
import { SkillsService } from './skills.service.js';
import { CreateSkillDto } from './dto/create-skill.dto.js';
import { Public } from '../auth/public.decorator.js';

@Controller('skills')
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Post()
  create(@Body() dto: CreateSkillDto) {
    return this.skillsService.create(dto);
  }

  @Public()
  @Get()
  findAll() {
    return this.skillsService.findAll();
  }
}