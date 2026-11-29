export class ImportError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'ImportError';
    this.status = status;
  }
}
