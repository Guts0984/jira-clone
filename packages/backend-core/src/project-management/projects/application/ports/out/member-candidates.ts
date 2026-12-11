/** Anticorruption layer port: PM's own question to Identity (#51). */
export interface MemberCandidates {
  findByEmail(email: string): Promise<{ userId: string } | null>;
}

export const MEMBER_CANDIDATES = Symbol('MEMBER_CANDIDATES');
