// Deklarasi tipe untuk food-search-handler.mjs (dipakai test Vitest di src/). Bukan Netlify Function.

export function handleFoodSearch(
  req: Request,
  env?: Record<string, string | undefined>,
  deps?: {
    fetch?: typeof fetch;
    authorize?: (req: Request) => Promise<boolean>;
    log?: (...a: unknown[]) => void;
  },
): Promise<Response>;
