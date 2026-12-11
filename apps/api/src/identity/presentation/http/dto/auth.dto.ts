import { ApiProperty } from '@nestjs/swagger';
import { DISPLAY_NAME_MAX_LENGTH, EMAIL_MAX_LENGTH, PasswordPolicy } from '@app/backend-core';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'ann@example.com', maxLength: EMAIL_MAX_LENGTH })
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email!: string;

  @ApiProperty({ minLength: PasswordPolicy.minLength, maxLength: PasswordPolicy.maxLength })
  @IsString()
  @MinLength(PasswordPolicy.minLength)
  @MaxLength(PasswordPolicy.maxLength)
  password!: string;

  @ApiProperty({ example: 'Ann', minLength: 1, maxLength: DISPLAY_NAME_MAX_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(DISPLAY_NAME_MAX_LENGTH)
  displayName!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'ann@example.com', maxLength: EMAIL_MAX_LENGTH })
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email!: string;

  @ApiProperty({ maxLength: PasswordPolicy.maxLength })
  @IsString()
  @MaxLength(PasswordPolicy.maxLength)
  password!: string;
}

export class CurrentUserDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  displayName!: string;
}
