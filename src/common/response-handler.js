export class HttpError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.status = statusCode;
    this.name = this.constructor.name;
  }
}
