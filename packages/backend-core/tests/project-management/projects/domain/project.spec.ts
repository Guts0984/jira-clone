import { describe, expect, it } from 'vitest';
import {
  AlreadyMember,
  OwnerProtected,
  ProjectIsArchived,
  ProjectNotFound,
  RoleNotAllowed,
} from '../../../../src/project-management/projects/domain/errors.js';
import { Project } from '../../../../src/project-management/projects/domain/project.js';
import { ProjectDescription } from '../../../../src/project-management/projects/domain/project-description.js';
import { ProjectName } from '../../../../src/project-management/projects/domain/project-name.js';
import {
  type ProjectAction,
  ProjectPermissions,
} from '../../../../src/project-management/projects/domain/project-permissions.js';
import type { Role } from '../../../../src/project-management/projects/domain/role.js';

const now = new Date('2026-01-01T00:00:00Z');
const OWNER = 'owner';
const ADMIN = 'admin';
const MEMBER = 'member';
const VIEWER = 'viewer';

function projectWithTeam(): Project {
  const project = Project.create({
    id: 'p1',
    name: ProjectName.from('Website'),
    description: ProjectDescription.from(''),
    ownerId: OWNER,
    now,
  });
  project.addMember(OWNER, ADMIN, 'ADMIN', now);
  project.addMember(OWNER, MEMBER, 'MEMBER', now);
  project.addMember(OWNER, VIEWER, 'VIEWER', now);
  project.pullEvents();
  return project;
}

describe('ProjectPermissions (assignment role table)', () => {
  const table: [ProjectAction, Role[]][] = [
    ['view', ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']],
    ['work-on-tasks', ['OWNER', 'ADMIN', 'MEMBER']],
    ['comment-and-attach', ['OWNER', 'ADMIN', 'MEMBER']],
    ['manage-members', ['OWNER', 'ADMIN']],
    ['change-details', ['OWNER', 'ADMIN']],
    ['archive', ['OWNER']],
    ['import', ['OWNER', 'ADMIN']],
  ];
  it.each(table)('%s is allowed only for %j', (action, allowed) => {
    for (const role of ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const) {
      expect(ProjectPermissions.can(role, action)).toBe(allowed.includes(role));
    }
  });
});

describe('Project', () => {
  it('makes the creator its Owner and only member', () => {
    const project = Project.create({
      id: 'p1',
      name: ProjectName.from(' Website '),
      description: ProjectDescription.from(''),
      ownerId: OWNER,
      now,
    });
    expect(project.members.map((m) => [m.userId, m.role])).toEqual([[OWNER, 'OWNER']]);
    expect(project.name.value).toBe('Website');
    expect(project.pullEvents().map((e) => e.name)).toEqual(['ProjectCreated']);
  });

  it('hides itself from a User who is not a member', () => {
    expect(() => projectWithTeam().archive('stranger', now)).toThrow(ProjectNotFound);
  });

  it('lets an Admin add Member role and Viewer, but not Admin or Owner', () => {
    const project = projectWithTeam();
    project.addMember(ADMIN, 'u5', 'VIEWER', now);
    expect(() => project.addMember(ADMIN, 'u6', 'ADMIN', now)).toThrow(RoleNotAllowed);
    expect(() => project.addMember(ADMIN, 'u6', 'OWNER', now)).toThrow(RoleNotAllowed);
  });

  it('never gets a second Owner and never loses its Owner', () => {
    const project = projectWithTeam();
    expect(() => project.addMember(OWNER, 'u5', 'OWNER', now)).toThrow(OwnerProtected);
    expect(() => project.changeMemberRole(OWNER, MEMBER, 'OWNER', now)).toThrow(OwnerProtected);
    expect(() => project.changeMemberRole(OWNER, OWNER, 'ADMIN', now)).toThrow(OwnerProtected);
    expect(() => project.removeMember(OWNER, OWNER, now)).toThrow(OwnerProtected);
  });

  it('does not let an Admin change or remove another Admin', () => {
    const project = projectWithTeam();
    project.addMember(OWNER, 'admin2', 'ADMIN', now);
    expect(() => project.changeMemberRole(ADMIN, 'admin2', 'VIEWER', now)).toThrow(RoleNotAllowed);
    expect(() => project.removeMember(ADMIN, 'admin2', now)).toThrow(RoleNotAllowed);
  });

  it('does not let the Member role or a Viewer manage people', () => {
    const project = projectWithTeam();
    expect(() => project.addMember(MEMBER, 'u5', 'VIEWER', now)).toThrow(RoleNotAllowed);
    expect(() => project.removeMember(VIEWER, MEMBER, now)).toThrow(RoleNotAllowed);
  });

  it('rejects adding someone who is already a member', () => {
    expect(() => projectWithTeam().addMember(OWNER, VIEWER, 'MEMBER', now)).toThrow(AlreadyMember);
  });

  it('records a public Member Removed event when a member is removed', () => {
    const project = projectWithTeam();
    project.removeMember(ADMIN, MEMBER, now);
    const [event] = project.pullEvents();
    expect(project.roleOf(MEMBER)).toBeUndefined();
    expect(event).toMatchObject({
      name: 'MemberRemoved',
      isPublic: true,
      metadata: { userId: MEMBER },
    });
  });

  it('rejects every change once archived, whatever the role', () => {
    const project = projectWithTeam();
    expect(() => project.archive(ADMIN, now)).toThrow(RoleNotAllowed);
    project.archive(OWNER, now);
    expect(() => project.addMember(OWNER, 'u5', 'VIEWER', now)).toThrow(ProjectIsArchived);
    expect(() =>
      project.changeDetails(VIEWER, ProjectName.from('New'), ProjectDescription.from(''), now),
    ).toThrow(ProjectIsArchived);
  });
});
