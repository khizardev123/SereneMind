/**
 * Calls avatar-service POST /auth/provision so SQLite stores the same
 * MongoDB ObjectId as users.id (Phase 2 user sync).
 *
 * The avatar endpoint is an upsert: creates when missing, updates when present.
 * It never creates a second row for the same ObjectId.
 */

export class AvatarProvisionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AvatarProvisionError";
  }
}

export type ProvisionAvatarUserInput = {
  id: string;
  name: string;
  email: string;
};

export type ProvisionAvatarUserResult = {
  created: boolean;
  user: { id: string; name: string; email: string };
};

export async function provisionAvatarUser(
  input: ProvisionAvatarUserInput,
): Promise<ProvisionAvatarUserResult> {
  const base =
    process.env.AVATAR_SERVICE_URL?.replace(/\/$/, "") ||
    "http://127.0.0.1:8001";
  const url = `${base}/auth/provision`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Optional shared secret (header X-Internal-Provision-Secret).
  // When unset, avatar-service allows localhost-only calls.
  const secret = process.env.INTERNAL_PROVISION_SECRET?.trim();
  if (secret) {
    headers["X-Internal-Provision-Secret"] = secret;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        id: input.id,
        name: input.name,
        email: input.email,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new AvatarProvisionError(
      `Avatar-service provision unreachable: ${detail}`,
    );
  }

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = (await res.json()) as { detail?: string; error?: string };
      detail = body.detail || body.error || detail;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new AvatarProvisionError(
      `Avatar-service provision failed (${res.status}): ${detail}`,
    );
  }

  const body = (await res.json()) as {
    created?: boolean;
    user?: { id?: string; name?: string; email?: string };
  };

  if (!body.user?.id || body.user.id !== input.id) {
    throw new AvatarProvisionError(
      `Avatar-service returned mismatched user id (expected ${input.id}, got ${body.user?.id ?? "none"})`,
    );
  }

  return {
    created: Boolean(body.created),
    user: {
      id: body.user.id,
      name: body.user.name ?? input.name,
      email: body.user.email ?? input.email,
    },
  };
}
