// dto/register.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class SignupDto {
  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiProperty({ example: 'newuser@example.com' })
  email: string;

  @ApiProperty({ example: 'securepassword' })
  password: string;
}
