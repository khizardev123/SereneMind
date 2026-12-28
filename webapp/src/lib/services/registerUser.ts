import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { signAuthToken } from "@/lib/auth/jwt";
import {
  AvatarProvisionError,
  provisionAvatarUser,
} from "@/lib/serenemind/provisionAvatarUser";
import type { RegisterBody } from "@/lib/validation/register";

export class DuplicateEmailError extends Error {
  constructor() {
    super("An account with this email already exists.");
    this.name = "DuplicateEmailError";
  }
}

export type { AvatarProvisionError };

export type RegisterResult = {
  user: { id: string; name: string; email: string };
  token: string;
};

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: number }).code === 11000
  );
}

/**
 * Persists a new user, provisions the same identity in avatar-service SQLite,
 * then returns a JWT for the session cookie (set in the Route Handler).
 *
 * Failure strategy: if avatar provision fails after Mongo create, delete the
 * Mongo user so registration does not leave a MongoDB-only identity.
 */
export async function registerUser(input: RegisterBody): Promise<RegisterResult> {
  await connectDB();

  const email = input.email.toLowerCase();

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new DuplicateEmailError();
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  let user;
  try {
    user = await User.create({
      name: input.name,
      email,
      password: passwordHash,
    });
  } catch (err: unknown) {
    if (isDuplicateKeyError(err)) {
      throw new DuplicateEmailError();
    }
    throw err;
  }

  const userId = user._id.toString();

  try {
    await provisionAvatarUser({
      id: userId,
      name: user.name,
      email: user.email,
    });
  } catch (err: unknown) {
    // Fail closed: roll back Mongo user to avoid split-brain identity.
    try {
      await User.deleteOne({ _id: user._id });
    } catch (rollbackErr: unknown) {
      console.error(
        "[registerUser] Failed to roll back Mongo user after provision error:",
        rollbackErr,
      );
    }

    if (err instanceof AvatarProvisionError) {
      throw err;
    }
    throw new AvatarProvisionError(
      err instanceof Error ? err.message : "Avatar-service provision failed",
    );
  }

  const token = signAuthToken(userId, user.email, user.name);

  return {
    user: {
      id: userId,
      name: user.name,
      email: user.email,
    },
    token,
  };
}
