/**
 * Route construction and validation.
 *
 * This module exists because of a bug that shipped: the gateway used to take a *string* path and
 * wrap it as `route\`${path}\``. Forge's `route` tagged template treats an interpolation as a
 * value to escape, so a whole path interpolated at once — starting with `/` and containing further
 * `/` separators — is rejected at call time with:
 *
 *     Disallowing path manipulation attempt. … product-fetch-api-route
 *
 * The rule Forge is enforcing: interpolate **values**, never path structure. `route` also strips
 * `..` and leading slashes from interpolations, so a value that looks like a path silently becomes
 * a different request rather than an error.
 *
 * `api.asApp().requestJira(route\`/rest/api/3/issue/${issueKey}?fields=summary\`)`      — correct
 * `api.asApp().requestJira(route\`${'/rest/api/3/issue/PAY-1'}\`)`                     — rejected
 * `api.asApp().requestJira('/rest/api/3/issue/PAY-1' as never)`                        — rejected
 *
 * `assertRoute` turns any future regression into a clear, local error instead of a 30-second
 * timeout inside Jira.
 */

import type { Route } from '@forge/api';

/**
 * Forge's own route type.
 *
 * Re-exported rather than re-declared: the SDK declares `Route = { readonly value: string }`, and
 * a structural copy with the wrong member name makes every `requestJira` call fail to typecheck.
 * At runtime the object also carries `value_`; only `value` is part of the contract.
 */
export type ForgeRoute = Route;
export type { Route };

/**
 * A value that is safe to put in a route interpolation: no slashes, no dot segments, no
 * percent-encoding, no control characters. Issue keys, page ids and project keys all satisfy this.
 */
export function isSafeRouteValue(value: unknown): boolean {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  const text = String(value);
  if (text.length === 0) return false;

  // Slashes are path structure; `..` is traversal. `route` rejects most of these itself, but it
  // silently *accepts* `&`, which would append a query parameter to the caller's request.
  if (/[/\\?#&=%]/.test(text)) return false;
  if (text.split('.').includes('..')) return false;
  if (/%2e|%2f|%5c/i.test(text)) return false;
  if (/[\u0000-\u001f\u007f\s]/.test(text)) return false;

  // Deliberately conservative: identifiers we interpolate are issue keys, page ids, project keys
  // and space keys. Nothing legitimate contains punctuation beyond these.
  if (!/^[A-Za-z0-9_.~:@-]+$/.test(text)) return false;

  // Dot segments are traversal even though they fit the charset above.
  if (/^\.+$/.test(text)) return false;
  return true;
}

/**
 * Fails fast when a request target is not a Forge route object.
 *
 * A `Route` instance has a `value_` property; a plain string does not. Checking for the property
 * rather than `instanceof` keeps this working across the bundled and unbundled SDK.
 */
export function assertRoute(target: unknown, callSite: string): ForgeRoute {
  if (target === null || typeof target !== 'object' || !('value' in (target as object))) {
    throw new Error(
      `${callSite} was not given a route. Build the target with the \`route\` tagged template and ` +
        'interpolate values only — never a whole path. Received: ' +
        (typeof target === 'string' ? JSON.stringify(target.slice(0, 80)) : typeof target),
    );
  }
  return target as ForgeRoute;
}

/** Readable form of a route for logging and error messages. */
export function routeLabel(target: ForgeRoute): string {
  return String(target.value);
}

/**
 * Rejects an unsafe interpolated value before it reaches `route`.
 *
 * `route` sanitises interpolations rather than raising, so a value containing `/` or `..` would
 * silently become a *different request*, and `&` would append a query parameter. Catching it here
 * keeps the failure local and legible instead of a puzzling 404 from Jira.
 */
export function assertKey(value: string, callSite: string): string {
  if (!isSafeRouteValue(value)) {
    throw new Error(
      `${callSite}: ${JSON.stringify(value)} is not a safe route segment. Ids and keys only — ` +
        'path structure belongs in the route template.',
    );
  }
  return String(value);
}
