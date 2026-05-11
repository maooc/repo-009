import { IsNotEmpty, IsString } from 'class-validator';

export class RejectReleaseDto {
  @IsNotEmpty()
  @IsString()
  comment: string;
}