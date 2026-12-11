import type { Project } from '../../../domain/project.js';

export interface ProjectRepository {
  add(project: Project): Promise<void>;
  findById(id: string): Promise<Project | null>;
  /** Conditional on the loaded version; throws VersionConflict if someone saved first. */
  save(project: Project): Promise<void>;
}

export const PROJECT_REPOSITORY = Symbol('PROJECT_REPOSITORY');
