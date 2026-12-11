import type { Member } from '@/entities/member/model/member';
import type { Project } from '@/entities/project/model/project';
import { RoleBadge } from '@/entities/project/ui/role-badge';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { Badge } from '@/ui/badge';
import { canManageMember, grantableRoles } from '../helpers/member-permissions';
import { MemberRoleSelect } from './member-role-select';
import { RemoveMemberButton } from './remove-member-button';

const joined = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

export function MemberRow({
  project,
  member,
  isMe,
}: {
  project: Project;
  member: Member;
  isMe: boolean;
}) {
  const manageable = canManageMember(project, member);
  return (
    <div className="flex flex-wrap items-center gap-4 px-5 py-4">
      <UserAvatar name={member.displayName} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate font-medium">
          {member.displayName}
          {isMe && (
            <Badge variant="secondary" className="font-normal">
              You
            </Badge>
          )}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {member.email} · joined {joined.format(new Date(member.joinedAt))}
        </p>
      </div>
      {manageable ? (
        <div className="flex items-center gap-2">
          <MemberRoleSelect
            projectId={project.id}
            member={member}
            roles={grantableRoles(project)}
          />
          <RemoveMemberButton projectId={project.id} member={member} />
        </div>
      ) : (
        <RoleBadge role={member.role} />
      )}
    </div>
  );
}
