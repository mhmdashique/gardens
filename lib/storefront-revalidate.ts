import { revalidatePath } from "next/cache";

/**
 * Purges the cached storefront output after an admin write so customers see
 * catalogue, content and settings changes immediately.
 */
export function revalidateStorefront() {
  try {
    revalidatePath("/", "layout");
  } catch (error) {
    // Revalidation is a best-effort cache concern; never fail a save because
    // of it (for example when called outside a request scope in tests).
    console.warn("Storefront revalidation skipped:", error);
  }
}
