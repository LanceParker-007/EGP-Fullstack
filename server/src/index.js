import dotenv from "dotenv";

import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";

dotenv.config();

const env = loadEnv();
const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
