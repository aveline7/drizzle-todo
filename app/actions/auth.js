"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "../../lib/db";
import { users } from "../../src/db/schema";
import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "../../lib/auth";

function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export async function register(previousState, formData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (name.length < 2) {
    return { error: "Name must be at least 2 characters." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { error: "Password must contain at least one letter and one number." };
  }
  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);
  let created;

  try {
    [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        role: "user",
        city: "Bishkek",
        timezone: "Asia/Bishkek",
      })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
  } catch {
    return { error: "We could not create your account. Please try again." };
  }

  if (!created) {
    return { error: "An account with this email already exists." };
  }

  await createSession(created.id);
  redirect("/");
}

export async function login(previousState, formData) {
  const email = normalizeEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const [user] = await db
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
