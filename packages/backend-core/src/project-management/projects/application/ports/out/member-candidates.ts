export interface MemberCandidates {
  findByEmail(email: string): Promise<{ userId: string } | null>;
}

export const MEMBER_CANDIDATES = Symbol('MEMBER_CANDIDATES');
