export interface GitCommit {
  hash: string;
  date: Date;
  author: string;
  message: string;
}

export interface GitFileHistory {
  filePath: string;
  commits: GitCommit[];
  lastModified: Date;
  totalCommits: number;
}

export interface GitBlameEntry {
  line: number;
  hash: string;
  author: string;
  date: Date;
}

export interface GitBlameSummary {
  filePath: string;
  entries: GitBlameEntry[];
  /** Map of author → line count */
  authorLines: Map<string, number>;
  primaryOwner: string;
}
