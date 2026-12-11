import { ProjectNotFound } from '../../domain/errors.js';
import type { Project } from '../../domain/project.js';
import type { ProjectRepository } from '../ports/out/project-repository.js';

export async function loadProject(
  projects: ProjectRepository,
  projectId: string,
): Promise<Project> {
  const project = await projects.findById(projectId);
  if (project === null) {
    throw new ProjectNotFound();
  }
  return project;
}
