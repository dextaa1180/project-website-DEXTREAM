import appConfig from "./configs/app.config.js";
import { createApp } from "./app.js";
const { PORT } = appConfig;
createApp().listen(PORT, () => {
    console.log(`server is running on http://localhost:${PORT}`);
});
