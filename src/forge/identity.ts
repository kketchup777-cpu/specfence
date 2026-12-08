/**
 * Where a Forge invocation says which site it belongs to.
 *
 * This is one of those places where the platform is wider than the docs suggest, and the
 * difference is not cosmetic: Rovo agents and MCP tool calls do **not** hand the function a
 * `cloudId` the way a UI resolver does. They hand it an `installContext`, and a function that
 * insists on `cloudId` therefore fails on exactly the surface the app exists to serve.
 *
 * That was a live defect, not a theory. Asking SpecFence Gatekeeper on `one-atlas-vfan` "what
 * rules govern MOBL-57?" returned:
 *
 *   The tool get-decision-context failed with a SERVICE_UNAVAILABLE error:
 *   "live mode requires a cloudId from the Forge resolver context."
 *
 * …for a site where Jira and Confluence were perfectly readable. So the site identity is read
 * from every shape Forge is known to send, and — critically — a missing one is *not* fatal: only
 * Teamwork Graph needs the id, and Jira and Confluence never do. The caller degrades to a
 * diagnostic instead of an outage.
 */

/** `ari:cloud:jira::site/<uuid>`, `ari:cloud:confluence::site/<uuid>`, and the ECOSYSTEM form. */
const SITE_ARI =
  /^ari:cloud:(?:jira|confluence|ecosystem|platform|graph)::[a-z-]*\/?site\/([0-9a-fA-F-]{36})\b/;

export interface SiteIdentity {
  /** The site's cloud id, when one of the shapes carried it. */
  cloudId: string | null;
  /** The raw `installContext` a Rovo/MCP invocation supplied, for logging and tests. */
  installContext: string | null;
}

function firstString(...candidates: (string | null | undefined)[]): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim() !== '') return candidate.trim();
  }
  return null;
}

/** Extracts a site uuid from an `installContext` ARI, or `null` when the shape is unknown. */
export function cloudIdFromInstallContext(installContext: string | null | undefined): string | null {
  if (typeof installContext !== 'string') return null;
  const match = SITE_ARI.exec(installContext.trim());
  if (match) return match[1];
  // Fallback for a bare uuid, which some invocation shapes pass as the install context.
  const bare = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/.exec(
    installContext.trim(),
  );
  return bare ? bare[1] : null;
}

/**
 * Reads the site identity from anything Forge passes a handler.
 *
 * Checked in order of reliability: an explicit id, then the `context` object some action payloads
 * nest, then `siteId`, then the ARI in `installContext`. `undefined` is an acceptable answer —
 * see `SiteIdentity.cloudId`.
 */
export function resolveSiteIdentity(
  context: { cloudId?: string; siteId?: string; installContext?: string } = {},
  payload?: { context?: { cloudId?: string; siteId?: string; installContext?: string } },
): SiteIdentity {
  const nested = payload?.context ?? {};
  const installContext = firstString(
    context.installContext,
    nested.installContext,
    (context as { installContext?: string }).installContext,
  );
  const cloudId = firstString(
    context.cloudId,
    nested.cloudId,
    context.siteId,
    nested.siteId,
    cloudIdFromInstallContext(installContext),
  );
  return { cloudId, installContext };
}

/**
 * A diagnostic for the one thing that genuinely needs `cloudId`: Teamwork Graph.
 *
 * Returned as a load note rather than thrown, so a Rovo or MCP call on a site whose id the
 * invocation did not carry still answers from Jira and Confluence and says what it could not
 * check. An empty goal list would be a lie; this is the honest version.
 */
export const TWG_NO_CLOUD_ID = {
  code: 'TWG_UNAVAILABLE',
  message:
    'Teamwork Graph was not queried because this invocation carried no site id, so goal and team ' +
    'rules are not part of this verdict. Jira and Confluence rules are unaffected.',
} as const;
