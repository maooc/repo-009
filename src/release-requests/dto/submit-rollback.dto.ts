import { IsNotEmpty, IsString } from 'class-validator';

export class SubmitRollbackDto {
  @IsNotEmpty()
  @IsString()
  rollbackNote: string;
}