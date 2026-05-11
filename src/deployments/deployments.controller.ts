import { Controller, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { DeploymentsService } from './deployments.service';
import { PipelineCallbackDto } from './dto/pipeline-callback.dto';
import { SubmitRollbackDto } from '../release-requests/dto/submit-rollback.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReleaseRequest } from '../entities/release-request.entity';
import { UserRole } from '../common/enums/user-role.enum';

@Controller('deployments')
export class DeploymentsController {
  constructor(private readonly deploymentsService: DeploymentsService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post(':releaseRequestId/trigger')
  async triggerDeployment(
    @Param('releaseRequestId') releaseRequestId: string,
    @CurrentUser() user: { id: string; username: string; role: UserRole },
  ): Promise<{ pipelineRunId: string; releaseRequest: ReleaseRequest }> {
    return this.deploymentsService.triggerDeployment(
      releaseRequestId,
      user.id,
      user.role,
    );
  }

  @Post('callback')
  async processCallback(
    @Body() pipelineCallbackDto: PipelineCallbackDto,
  ): Promise<{ processed: boolean; releaseRequest?: ReleaseRequest }> {
    return this.deploymentsService.processCallback(pipelineCallbackDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':releaseRequestId/rollback')
  async submitRollback(
    @Param('releaseRequestId') releaseRequestId: string,
    @Body() submitRollbackDto: SubmitRollbackDto,
    @CurrentUser() user: { id: string; username: string; role: UserRole },
  ): Promise<ReleaseRequest> {
    return this.deploymentsService.submitRollback(
      releaseRequestId,
      user.id,
      user.role,
      submitRollbackDto.rollbackNote,
    );
  }
}