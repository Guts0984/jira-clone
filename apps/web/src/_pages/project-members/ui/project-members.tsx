'use client';

import { useQuery } from '@tanstack/react-query';
import { Archive } from 'lucide-react';
import { membersQueryOptions } from '@/entities/member/api/member-queries';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { ProjectError } from '@/entities/project/ui/project-error';
import { meQueryOptions } from '@/entities/user/api/me-query';
import { Card } from '@/ui/card';
import { Skeleton } from '@/ui/skeleton';
import { grantableRoles } from '../helpers/member-permissions';
import { AddMemberDialog } from './add-member-dialog';
import { MemberRow } from './member-row';

export function ProjectMembers({ projectId }: { projectId: string }) {
  const project = useQuery(projectQueryOptions(projectId));
  const members = useQuery(membersQueryOptions(projectId));
  const { data: me } = useQuery(meQueryOptions());

  if (project.error ?? members.error) {
    return <ProjectError error={(project.error ?? members.error)!} />;
  }
  if (project.isPending || members.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const roles = grantableRoles(project.data);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
          <p className="text-sm text-muted-foreground">
            {members.data.total} {members.data.total === 1 ? 'person' : 'people'} in{' '}
            {project.data.name}
          </p>
        </div>
        {roles.length > 0 && <AddMemberDialog projectId={projectId} roles={roles} />}
      </div>
      {project.data.archived && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Archive className="size-4" aria-hidden />
          The project is archived, so members can&apos;t be changed.
        </p>
      )}
      <Card className="gap-0 divide-y py-0">
        {members.data.items.map((member) => (
          <MemberRow
            key={member.userId}
            project={project.data}
            member={member}
            isMe={member.userId === me?.id}
          />
        ))}
      </Card>
    </div>
  );
}
