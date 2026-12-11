import { AggregateRoot } from '../../../platform/domain/aggregate-root.js';
import {
  AlreadyMember,
  MemberNotFound,
  OwnerProtected,
  ProjectIsArchived,
  ProjectNotFound,
  RoleNotAllowed,
} from './errors.js';
import {
  MemberAdded,
  MemberRemoved,
  MemberRoleChanged,
  ProjectArchived,
  ProjectCreated,
  ProjectDetailsChanged,
} from './events.js';
import { Member } from './member.js';
import type { ProjectDescription } from './project-description.js';
import type { ProjectName } from './project-name.js';
import { type ProjectAction, ProjectPermissions } from './project-permissions.js';
import type { Role } from './role.js';

type ProjectState = {
  id: string;
  name: ProjectName;
  description: ProjectDescription;
  members: Member[];
  archivedAt: Date | null;
};

export class Project extends AggregateRoot {
  private state: ProjectState;

  private constructor(state: ProjectState, version: number) {
    super(state.id, version);
    this.state = state;
  }

  static create(props: {
    id: string;
    name: ProjectName;
    description: ProjectDescription;
    ownerId: string;
    now: Date;
  }): Project {
    const { id, name, description, ownerId, now } = props;
    const project = new Project(
      { id, name, description, members: [new Member(ownerId, 'OWNER', now)], archivedAt: null },
      1,
    );
    project.recordEvent(new ProjectCreated(id, ownerId, now, { name: name.value }));
    return project;
  }

  static restore(state: ProjectState, version: number): Project {
    return new Project(state, version);
  }

  get name(): ProjectName {
    return this.state.name;
  }

  get description(): ProjectDescription {
    return this.state.description;
  }

  get archivedAt(): Date | null {
    return this.state.archivedAt;
  }

  get members(): readonly Member[] {
    return this.state.members;
  }

  roleOf(userId: string): Role | undefined {
    return this.findMember(userId)?.role;
  }

  changeDetails(
    actorId: string,
    name: ProjectName,
    description: ProjectDescription,
    now: Date,
  ): void {
    this.authorize(actorId, 'change-details');
    this.state.name = name;
    this.state.description = description;
    this.recordEvent(new ProjectDetailsChanged(this.id, actorId, now, { name: name.value }));
  }

  archive(actorId: string, now: Date): void {
    this.authorize(actorId, 'archive');
    this.state.archivedAt = now;
    this.recordEvent(new ProjectArchived(this.id, actorId, now));
  }

  addMember(actorId: string, userId: string, role: Role, now: Date): void {
    const actorRole = this.authorize(actorId, 'manage-members');
    if (actorRole === 'ADMIN' && (role === 'ADMIN' || role === 'OWNER')) {
      throw new RoleNotAllowed();
    }
    if (role === 'OWNER') {
      throw new OwnerProtected();
    }
    if (this.findMember(userId)) {
      throw new AlreadyMember();
    }
    this.state.members.push(new Member(userId, role, now));
    this.recordEvent(new MemberAdded(this.id, actorId, now, userId, role));
  }

  changeMemberRole(actorId: string, userId: string, role: Role, now: Date): void {
    const actorRole = this.authorize(actorId, 'manage-members');
    const member = this.getMember(userId);
    if (member.role === 'OWNER') {
      throw new OwnerProtected();
    }
    if (
      actorRole === 'ADMIN' &&
      (member.role === 'ADMIN' || role === 'ADMIN' || role === 'OWNER')
    ) {
      throw new RoleNotAllowed();
    }
    if (role === 'OWNER') {
      throw new OwnerProtected();
    }
    if (member.role === role) {
      return;
    }
    const from = member.role;
    member.role = role;
    this.recordEvent(new MemberRoleChanged(this.id, actorId, now, userId, from, role));
  }

  removeMember(actorId: string, userId: string, now: Date): void {
    const actorRole = this.authorize(actorId, 'manage-members');
    const member = this.getMember(userId);
    if (member.role === 'OWNER') {
      throw new OwnerProtected();
    }
    if (actorRole === 'ADMIN' && member.role === 'ADMIN') {
      throw new RoleNotAllowed();
    }
    this.state.members = this.state.members.filter((m) => m.userId !== userId);
    this.recordEvent(new MemberRemoved(this.id, actorId, now, userId));
  }

  /** 404 for non-members, 409 when archived (except reading), 403 when the role can't. */
  authorize(actorId: string, action: ProjectAction): Role {
    const role = this.roleOf(actorId);
    if (role === undefined) {
      throw new ProjectNotFound();
    }
    if (action !== 'view' && this.state.archivedAt !== null) {
      throw new ProjectIsArchived();
    }
    if (!ProjectPermissions.can(role, action)) {
      throw new RoleNotAllowed();
    }
    return role;
  }

  private findMember(userId: string): Member | undefined {
    return this.state.members.find((m) => m.userId === userId);
  }

  private getMember(userId: string): Member {
    const member = this.findMember(userId);
    if (!member) {
      throw new MemberNotFound();
    }
    return member;
  }
}
