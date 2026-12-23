import { openTestDb } from "../test-db";

export default function setup() {
  return openTestDb(55433);
}
