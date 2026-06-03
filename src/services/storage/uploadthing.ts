import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

/**
 * Typed UploadThing React helpers. `import type` on the router keeps the
 * server-only core out of the client bundle.
 */
export const { useUploadThing, uploadFiles } =
  generateReactHelpers<OurFileRouter>();
