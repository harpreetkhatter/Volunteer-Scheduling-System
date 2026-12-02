export function checkAuth(user) {
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required",
    };
  }
  return { ok: true, user };
}

export function checkCoordinator(user) {
  const auth = checkAuth(user);
  if (!auth.ok) {
    return auth;
  }
  if (user.role !== "coordinator") {
    return {
      ok: false,
      status: 403,
      error: "Coordinator access required",
    };
  }
  return { ok: true, user };
}
