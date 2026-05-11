import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeploymentRecord } from '../entities/deployment-record.entity';
import { ReleaseRequest } from '../entities/release-request.entity';
import { DeploymentsService } from './deployments.service';
import { DeploymentsController } from './deployments.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([DeploymentRecord, ReleaseRequest]),
  ],
  controllers: [DeploymentsController],
  providers: [DeploymentsService],
})
export class DeploymentsModule {}