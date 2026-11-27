import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload, LoginResponse, User } from './auth.interface';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly users: User[] = [
    { id: 1, username: 'Rajesh', password: 'Rajes@25' },
    { id: 2, username: 'Jay', password: 'Jay78!!' },
  ];

  constructor(private readonly jwtService: JwtService) {}

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = this.users.find(
      (u) => u.username === dto.username && u.password === dto.password,
    );

    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const payload: JwtPayload = { sub: user.id, username: user.username };
    return { accessToken: await this.jwtService.signAsync(payload) };
  }
}
