import fs from "node:fs";
import path from "node:path";

const databasePath = path.resolve(__dirname, "../data/test.sqlite");
const databaseFiles = [
  databasePath,
  `${databasePath}-shm`,
  `${databasePath}-wal`,
];

function removeTestDatabase() {
  for (const file of databaseFiles) {
    fs.rmSync(file, { force: true });
  }
}

export function setup() {
  removeTestDatabase();

  return () => {
    removeTestDatabase();
  };
}
