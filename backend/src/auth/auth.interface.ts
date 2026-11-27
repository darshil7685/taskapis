export interface User {
  id: number;
  username: string;
  password: string;
}

export interface JwtPayload {
  sub: number;
  username: string;
}

export interface LoginResponse {
  accessToken: string;
}
