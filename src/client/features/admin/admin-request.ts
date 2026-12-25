// Fastify rejects an empty body declared as JSON, including on DELETE.
export function adminMutation(method: "POST" | "PUT" | "DELETE", data?: object): RequestInit {
  const headers = { "x-koma-admin": "1" };
  if (data === undefined) return { method, headers };
  return { method, headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(data) };
}
