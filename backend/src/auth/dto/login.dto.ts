import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'Rajesh' })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ example: 'Rajes@25' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
