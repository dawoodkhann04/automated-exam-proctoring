/**
 * Loaded FIRST by the tests: points the app at a separate test database
 * (exam_proctoring_test) so running tests never touches your real data.
 */
import dotenv from "dotenv";

dotenv.config({ quiet: true });
process.env.MONGO_URI = (process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/exam_proctoring").replace(
  /\/([^/?]+)(\?|$)/,
  "/exam_proctoring_test$2",
);
