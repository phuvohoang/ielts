// A persisted pre-semantic session fixture for backward-compatibility tests.
import { runSchema, parts, type Family, type Run } from "./model";
export function legacyRun(
  families: Family[],
  requested: Run["requested"] = 10,
  pool: Run["pool"] = "all",
) {
  return runSchema.parse({
    id: crypto.randomUUID(),
    createdAt: 1,
    updatedAt: 1,
    requested,
    pool,
    index: 0,
    completed: false,
    questions: families.map((family) => ({
      family,
      order: [...parts],
      answers: {},
      checked: false,
      verbGiven: true,
    })),
  });
}
