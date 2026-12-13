/**
 * Keep the session cookie name in a tiny, dependency-free module so both the
 * Node proxy and the React server code can import it without pulling in UI
 * dependencies.
 */
export const SESSION_COOKIE = "applyflow_session";
