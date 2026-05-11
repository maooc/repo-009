import { IsOptional, IsString } from 'class-validator';

export class ApproveReleaseDto {
  @IsOptional()
  @IsString()
  comment?: string;
}