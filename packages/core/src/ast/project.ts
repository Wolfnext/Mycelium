import {
  Project,
  type ProjectOptions,
  ScriptTarget,
  ModuleKind,
  ModuleResolutionKind,
} from 'ts-morph';

let cachedProject: Project | null = null;
let cachedTsconfig: string | undefined;

const DEFAULT_COMPILER_OPTIONS = {
  allowJs: true,
  target: ScriptTarget.ESNext,
  module: ModuleKind.NodeNext,
  moduleResolution: ModuleResolutionKind.NodeNext,
} as const;

export function getProject(tsConfigFilePath?: string): Project {
  if (cachedProject && cachedTsconfig === tsConfigFilePath) {
    return cachedProject;
  }

  const options: ProjectOptions = {
    skipAddingFilesFromTsConfig: false,
    skipFileDependencyResolution: false,
  };

  if (tsConfigFilePath) {
    options.tsConfigFilePath = tsConfigFilePath;
  } else {
    options.compilerOptions = DEFAULT_COMPILER_OPTIONS;
    options.skipAddingFilesFromTsConfig = true;
  }

  cachedProject = new Project(options);
  cachedTsconfig = tsConfigFilePath;
  return cachedProject;
}

export function createProjectFromFiles(filePaths: string[]): Project {
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    compilerOptions: DEFAULT_COMPILER_OPTIONS,
  });
  for (const fp of filePaths) {
    project.addSourceFileAtPath(fp);
  }
  return project;
}

export function resetProject(): void {
  cachedProject = null;
  cachedTsconfig = undefined;
}
