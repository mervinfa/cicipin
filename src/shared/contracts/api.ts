export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "LOCATION_INACCURATE"
  | "SHARE_INACTIVE"
  | "EMAIL_TAKEN"
  | "ORDER_STATE_CONFLICT"
  | "ITEM_SOLD_OUT"
  | "TOO_MANY_PENDING"
  | "VENDOR_NOT_AVAILABLE"
  | "TOO_MANY_DEMAND_PINS"
  | "REVIEW_EXISTS";

export type ApiSuccessResponse<T> = {
  data: T;
  serverTime: string;
};

export type ApiErrorResponse = {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
};

export type PaginatedList<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};
