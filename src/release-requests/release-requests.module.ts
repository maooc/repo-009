import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReleaseRequest } from '../entities/release-request.entity';
import { Application } from '../entities/application.entity';
import { Environment } from '../entities/environment.entity';
import { ReleaseRequestsService } from './release-requests.service';
import { ReleaseRequestsController } from './release-requests.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ReleaseRequest, Application, Environment]),
  ],
  controllers: [ReleaseRequestsController],
  providers: [ReleaseRequestsService],
  exports: [ReleaseRequestsService, TypeOrmModule],
})
export class ReleaseRequestsModule {}