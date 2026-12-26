/**
 * An error we throw on purpose, with the HTTP status code to send back.
 * Example: throw new AppError(401, "Invalid email or password.")
 * The error handler turns it into a clean JSON response.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
  }
}
