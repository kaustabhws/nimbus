import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

/**
 * Clerk auth boundary. In Next.js 16 the `middleware` convention is deprecated
 * in favour of `proxy`, but `middleware.ts` is still supported for the edge
 * runtime that Clerk relies on, so we keep it here.
 */
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  // UploadThing handles its own auth inside the file router's `.middleware()`.
  // Its server-to-server upload callback carries no Clerk session, so it must be
  // exempt here or the callback is rejected (404) and uploads fail.
  "/api/uploadthing(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpg|jpeg|gif|svg|png|webp|ico|ttf|woff2?|map)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
