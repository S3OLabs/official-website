// Disposable identities and images for the CRUD audit; never prints credentials.
const { PrismaClient } = require("@prisma/client");
const { randomUUID, randomBytes, createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const sharp = require("sharp");
const argon2 = require("argon2");
const db = new PrismaClient(),
  file = "/tmp/s3olabs-crud-audit-fixture.json";
async function main() {
  if (process.argv[2] === "cleanup") {
    const data = JSON.parse(await fs.readFile(file, "utf8"));
    for (const account of data.accounts) {
      const user = await db.user.findUnique({ where: { id: account.id } });
      if (
        user &&
        user.email === account.email &&
        /^s3olabs-audit-[a-f0-9-]+@example\.test$/.test(user.email)
      )
        await db.user.delete({ where: { id: user.id } });
    }
    await fs.unlink(file);
    console.log("Disposable audit accounts removed.");
    return;
  }
  try {
    await fs.access(file);
    throw Error("An audit fixture already exists; clean it up first.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const result = { accounts: [], sessions: {}, images: {} };
  for (const suspended of [false, true]) {
    const email = "s3olabs-audit-" + randomUUID() + "@example.test";
    // These test accounts never use password login. Tokens are scoped to this local audit.
    const user = await db.user.create({
      data: {
        email,
        passwordHash: await argon2.hash(randomBytes(32).toString("hex")),
        accountStatus: suspended ? "SUSPENDED" : "ACTIVE",
      },
    });
    result.accounts.push({ id: user.id, email });
    for (const state of suspended
      ? ["suspended"]
      : ["regular", "expired", "revoked"]) {
      const raw = randomBytes(32).toString("hex");
      const session = await db.session.create({
        data: {
          userId: user.id,
          familyId: createHash("sha256").update(raw).digest("hex"),
          idleExpiresAt: new Date(
            Date.now() + (state === "expired" ? -60000 : 900000),
          ),
          absoluteExpiresAt: new Date(Date.now() + 1800000),
          status: state === "revoked" ? "REVOKED" : "ACTIVE",
        },
      });
      result.sessions[state] = {
        cookie: "s3olabs_session=" + raw,
        csrf: session.id,
      };
    }
  }
  for (const format of ["png", "jpeg", "webp"])
    result.images[format] = (
      await sharp({
        create: { width: 4, height: 4, channels: 3, background: "#9a58cf" },
      })
        .toFormat(format)
        .toBuffer()
    ).toString("base64");
  await fs.writeFile(file, JSON.stringify(result), { mode: 0o600, flag: "wx" });
  console.log(
    "Created two disposable audit accounts; private fixture saved to a temporary file.",
  );
}
main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
