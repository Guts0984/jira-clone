import type { components } from '@app/contracts';

export type Member = components['schemas']['MemberDto'];
export type GrantableRole = Exclude<Member['role'], 'OWNER'>;
