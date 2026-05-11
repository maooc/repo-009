import { Module, Global } from '@nestjs/common';
import { StateMachineService } from './services/state-machine.service';
import { MockPipelineProviderService } from './services/mock-pipeline-provider.service';

@Global()
@Module({
  providers: [StateMachineService, MockPipelineProviderService],
  exports: [StateMachineService, MockPipelineProviderService],
})
export class CommonModule {}