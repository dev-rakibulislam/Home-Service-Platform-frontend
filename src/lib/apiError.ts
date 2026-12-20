type ApiErrorDetail = {
  path?: string | string[];
  message?: unknown;
};

type ApiEnvelopeShape = {
  message?: string;
  errorDetails?: unknown;
};

type ApiErrorShape = {
  message?: string;
  data?: ApiEnvelopeShape;
  response?: {
    _data?: ApiEnvelopeShape;
  };
};

function readErrorDetail(details: unknown): string | undefined {
  if (typeof details === "string" && details.trim()) {
    return details;
  }

  if (!Array.isArray(details)) {
    return undefined;
  }

  for (const detail of details) {
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    if (typeof detail === "object" && detail !== null) {
      const message = (detail as ApiErrorDetail).message;

      if (typeof message === "string" && message.trim()) {
        return message;
      }
    }
  }

  return undefined;
}

function readApiErrorMessage(error: unknown): string | undefined {
  if (typeof error === "string") {
    return error || undefined;
  }

  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const apiError = error as ApiErrorShape;
  const envelope = apiError.data ?? apiError.response?._data;
  const message = envelope?.message ?? apiError.message;
  const detail = readErrorDetail(envelope?.errorDetails);

  if (message === "Validation Error" || message === "Something went wrong") {
    return detail ?? message;
  }

  return message || detail;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong",
) {
  return readApiErrorMessage(error) ?? fallback;
}
