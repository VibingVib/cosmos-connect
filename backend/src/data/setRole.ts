import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { ROLES, User, type Role } from "../models/user.js";

const [email, role = "admin"] = process.argv.slice(2);
if (!email || !ROLES.includes(role as Role)) {
  console.error("Use: npm run set-role -- person@example.com admin");
  process.exit(1);
}
await connectDatabase();
const user = await User.findOneAndUpdate({ email: email.toLowerCase() }, { role: role as Role });
console.log(user ? `@${user.username} is now ${role}.` : "No account uses that email. Register on the site first.");
await disconnectDatabase();
