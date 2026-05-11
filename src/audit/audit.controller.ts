import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuditService } from './audit.service';
import { AuditLog, AuditAction } from '../entities/audit-log.entity';

@Controller('audit-logs')
@UseGuards(AuthGuard('jwt'))
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async findAll(
    @Query('releaseRequestId') releaseRequestId?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: AuditAction,
  ): Promise<AuditLog[]> {
    return this.auditService.findAll(releaseRequestId, userId, action);
  }
}