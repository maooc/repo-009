import { Injectable, BadRequestException } from '@nestjs/common';
import { ReleaseStatus } from '../enums/release-status.enum';

@Injectable()
export class StateMachineService {
  private readonly validTransitions: Map<ReleaseStatus, ReleaseStatus[]> = new Map([
    [ReleaseStatus.SUBMITTED, [ReleaseStatus.APPROVED, ReleaseStatus.REJECTED]],
    [ReleaseStatus.APPROVED, [ReleaseStatus.DEPLOYING]],
    [ReleaseStatus.DEPLOYING, [ReleaseStatus.DEPLOYED, ReleaseStatus.FAILED]],
    [ReleaseStatus.FAILED, [ReleaseStatus.ROLLED_BACK]],
    [ReleaseStatus.ROLLED_BACK, [ReleaseStatus.CLOSED]],
    [ReleaseStatus.REJECTED, []],
    [ReleaseStatus.DEPLOYED, []],
    [ReleaseStatus.CLOSED, []],
  ]);

  canTransition(from: ReleaseStatus, to: ReleaseStatus): boolean {
    const allowedTransitions = this.validTransitions.get(from) || [];
    return allowedTransitions.includes(to);
  }

  validateTransition(from: ReleaseStatus, to: ReleaseStatus): void {
    if (!this.canTransition(from, to)) {
      throw new BadRequestException(
        `Invalid state transition: cannot transition from '${from}' to '${to}'`,
      );
    }
  }

  isFinalState(status: ReleaseStatus): boolean {
    return [
      ReleaseStatus.REJECTED,
      ReleaseStatus.DEPLOYED,
      ReleaseStatus.CLOSED,
    ].includes(status);
  }

  isDeployingState(status: ReleaseStatus): boolean {
    return status === ReleaseStatus.DEPLOYING;
  }

  isFailedState(status: ReleaseStatus): boolean {
    return status === ReleaseStatus.FAILED;
  }
}