import { IsString, IsNumber, Min } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  userId: string;

  @IsNumber()
  @Min(0)
  amount: number;
}