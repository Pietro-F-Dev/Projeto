import { openTestDb } from "../../../backend/tests/test-db";

export default function setup() {
  return openTestDb(55434);
}
