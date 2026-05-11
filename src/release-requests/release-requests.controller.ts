import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ReleaseRequestsService } from './release-requests.service';
import { CreateReleaseRequestDto } from './dto/create-release-request.dto';
import { SubmitRollbackDto } from './dto/submit-rollback.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReleaseRequest } from '../entities/release-request.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { AuditService } from '../audit/audit.service';

@Controller('release-requests')
@UseGuards(AuthGuard('jwt'))
export class ReleaseRequestsController {
  constructor(
    private readonly releaseRequestsService: ReleaseRequestsService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  async create(
    @Body() createReleaseRequestDto: CreateReleaseRequestDto,
    @CurrentUser() user: { id: string; username: string; role: string },
  ): Promise<ReleaseRequest> {
    const releaseRequest = await this.releaseRequestsService.create(
      createReleaseRequestDto,
      user.id,
    );

    await this.auditService.logCreateReleaseRequest(
      user.id,
      releaseRequest.id,
      {
        title: createReleaseRequestDto.title,
        version: createReleaseRequestDto.version,
        applicationId: createReleaseRequestDto.applicationId,
        environmentId: createReleaseRequestDto.environmentId,
      },
    );

    return releaseRequest;
  }

  @Get()
  async findAll(
    @Query('applicationId') applicationId?: string,
    @Query('environmentId') environmentId?: string,
    @Query('status') status?: ReleaseStatus,
  ): Promise<ReleaseRequest[]> {
    return this.releaseRequestsService.findAll(applicationId, environmentId, status);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<ReleaseRequest> {
    return this.releaseRequestsService.findOne(id);
  }
}