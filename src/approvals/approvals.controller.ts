import { Controller, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApprovalsService } from './approvals.service';
import { ApproveReleaseDto } from './dto/approve-release.dto';
import { RejectReleaseDto } from './dto/reject-release.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReleaseRequest } from '../entities/release-request.entity';
import { UserRole } from '../common/enums/user-role.enum';

@Controller('approvals')
@UseGuards(AuthGuard('jwt'))
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @Post(':releaseRequestId/approve')
  async approve(
    @Param('releaseRequestId') releaseRequestId: string,
    @Body() approveReleaseDto: ApproveReleaseDto,
    @CurrentUser() user: { id: string; username: string; role: UserRole },
  ): Promise<ReleaseRequest> {
    return this.approvalsService.approve(
      releaseRequestId,
      user.id,
      user.role,
      approveReleaseDto.comment,
    );
  }

  @Post(':releaseRequestId/reject')
  async reject(
    @Param('releaseRequestId') releaseRequestId: string,
    @Body() rejectReleaseDto: RejectReleaseDto,
    @CurrentUser() user: { id: string; username: string; role: UserRole },
  ): Promise<ReleaseRequest> {
    return this.approvalsService.reject(
      releaseRequestId,
      user.id,
      user.role,
      rejectReleaseDto.comment,
    );
  }
}