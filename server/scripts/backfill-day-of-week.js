import { connectDb } from "../src/db.js";
import Class from "../src/models/Class.js";

async function run() {
  await connectDb();
  const res = await Class.updateMany(
    { $or: [{ day_of_week: null }, { day_of_week: { $exists: false } }] },
    { $set: { day_of_week: 1 } }
  );
  console.log(`Updated: ${res.modifiedCount || 0}`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
