import { fileURLToPath } from "node:url";
import { clientCache } from "./middlewares/cache.js";
import express, {} from "express";
import errorHandler from "./middlewares/errorHandler.js";
import otakudesuRouter from "./routes/otakudesu.routes.js";
import samehadakuRouter from "./routes/samehadaku.routes.js";
import kuramanimeRouter from "./routes/kuramanime.routes.js";
import oploverzRouter from "./routes/oploverz.routes.js";
import setPayload from "./helpers/setPayload.js";
import cors from "cors";
import { createWebRouter } from "./web/router.js";
import { otakudesuSource } from "./web/source.js";
export function createApp(source = otakudesuSource) {
    const app = express();
    app.use(cors());
    app.use(clientCache(1));
    app.get("/", (req, res, next) => {
        res.vary("Accept");
        // browser diteruskan ke halaman home, client API tetap dapat JSON
        if (req.accepts(["json", "html"]) === "html")
            return next();
        const routes = [
            {
                method: "GET",
                path: "/otakudesu",
                description: "Otakudesu",
                pathParams: [],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/kuramanime",
                description: "Kuramanime",
                pathParams: [],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/oploverz",
                description: "Oploverz",
                pathParams: [],
                queryParams: [],
            },
        ];
        res.json(setPayload(res, {
            data: { routes },
        }));
    });
    app.use("/otakudesu", otakudesuRouter);
    app.use("/kuramanime", kuramanimeRouter);
    app.use("/samehadaku", samehadakuRouter);
    app.use("/oploverz", oploverzRouter);
    // ../public/ berlaku untuk src/ maupun dist/
    app.use("/assets", express.static(fileURLToPath(new URL("../public/", import.meta.url))));
    app.use(createWebRouter(source));
    app.use(errorHandler);
    return app;
}
