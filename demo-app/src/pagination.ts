export interface PageResult<T> {
  readonly items: ReadonlyArray<T>;
  readonly totalItems: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  readonly hasPrevious: boolean;
}

export function paginate<T>(items: ReadonlyArray<T>, page: number, pageSize: number): PageResult<T> {
  if (page < 1) {
    throw new Error('Page number must be 1 or greater');
  }
  if (pageSize < 1) {
    throw new Error('Page size must be positive');
  }

  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const validPage = Math.min(page, totalPages);

  const start = (validPage - 1) * pageSize;
  const end = start + pageSize;
  const sliceItems = items.slice(start, end);

  return {
    items: sliceItems,
    totalItems,
    page: validPage,
    pageSize,
    totalPages,
    hasNext: validPage < totalPages,
    hasPrevious: validPage > 1
  };
}

export function validatePaginationParams(page: number, pageSize: number): boolean {
  if (page < 1 || pageSize < 1 || pageSize > 200) {
    return false;
  }
  return true;
}

export function calculateOffset(page: number, pageSize: number): number {
  if (page < 1 || pageSize < 1) {
    throw new Error('Page and pageSize must be positive');
  }
  return (page - 1) * pageSize;
}
