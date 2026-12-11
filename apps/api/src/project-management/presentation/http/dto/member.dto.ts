import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, MaxLength } from 'class-validator';

const ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
const GRANTABLE = ['ADMIN', 'MEMBER', 'VIEWER'] as const;
type Grantable = (typeof GRANTABLE)[number];

export class AddMemberDto {
  @ApiProperty({ example: 'ben@example.com', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ enum: GRANTABLE })
  @IsIn(GRANTABLE)
  role!: Grantable;
}

export class ChangeMemberRoleDto {
  @ApiProperty({ enum: GRANTABLE })
  @IsIn(GRANTABLE)
  role!: Grantable;
}

export class MemberDto {
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ enum: ROLES }) role!: (typeof ROLES)[number];
  @ApiProperty({ type: String, format: 'date-time' }) joinedAt!: Date;
}

export class MemberPageDto {
  @ApiProperty({ type: [MemberDto] }) items!: MemberDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
