import { ApiProperty } from '@nestjs/swagger';
import { LoginResponse } from '../auth.interface';

export class LoginResponseDto implements LoginResponse {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;
}
