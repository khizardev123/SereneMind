import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { signAuthToken } from "@/lib/auth/jwt";
import { provisionAvatarUser } from "@/lib/serenemind/provisionAvatarUser";

/** Same message for unknown user and wrong password (no user enumeration). */
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password.");
    this.name = "InvalidCredentialsError";
  }
}

export type LoginResult = {
  user: { id: string; name: string; email: string };
  token: string;
};

/**
 * Authenticates against MongoDB, then ensures the same ObjectId exists in
 * avatar-service SQLite via upsert provision (create if missing, no duplicates).
 *
 * Login remains successful even if provision fails (logged only), so existing
 * sign-in behavior is preserved while AUTH_DISABLED is still true.
 */
export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<LoginResult> {
  await connectDB();

  const email = input.email.toLowerCase().trim();

  const user = await User.findOne({ email }).select("+password").exec();

  if (!user) {
    throw new InvalidCredentialsError();
  }

  const passwordOk = await bcrypt.compare(input.password, user.password);
  if (!passwordOk) {
    throw new InvalidCredentialsError();
  }

  const userId = user._id.toString();

  try {
    // Upsert: creates when absent, updates when present — never duplicates by id.
    await provisionAvatarUser({
      id: userId,
      name: user.name,
      email: user.email,
    });
  } catch (err: unknown) {
    console.error(
      "[loginUser] Avatar provision backfill failed (login continues):",
      err instanceof Error ? err.message : err,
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
