import { mockFolders } from "./mockData.js";

export function App() {
  return (
    <main>
      <h1>RDD Sandbox</h1>
      <ul>
        {mockFolders.map((folder) => (
          <li key={folder.name}>
            {folder.name}: {folder.documents} documents
          </li>
        ))}
      </ul>
    </main>
  );
}
