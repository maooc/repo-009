import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { EnvironmentsService } from './environments.service';
import { Environment } from '../entities/environment.entity';

@Controller('environments')
@UseGuards(AuthGuard('jwt'))
export class EnvironmentsController {
  constructor(private readonly environmentsService: EnvironmentsService) {}

  @Get()
  async findAll(): Promise<Environment[]> {
    return this.environmentsService.findAll();
  }
}