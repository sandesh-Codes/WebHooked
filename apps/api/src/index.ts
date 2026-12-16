import { app } from "./app.js";

const port = Number(process.env.PORT) || 3000;

const serviceName = "webhooked";
app.listen(port, () => {
  console.log(`${serviceName} api listening on port ${port}`);
});