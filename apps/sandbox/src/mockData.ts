// Mock data only. The Sandbox must never read real project data.
export interface MockFolder {
  name: string;
  documents: number;
}

export const mockFolders: readonly MockFolder[] = [
  { name: "architecture", documents: 4 },
  { name: "domain", documents: 7 },
  { name: "operations", documents: 2 },
];
