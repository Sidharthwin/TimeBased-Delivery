import "dotenv/config";
import app from "./app.js";
import prisma from "./config/database.js";

const PORT = process.env.PORT || 5001;

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

let shuttingDown = false;

async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received; closing the server`);

    server.close(async (serverError) => {
        if (serverError) {
            console.error("HTTP server did not close cleanly");
            process.exitCode = 1;
        }

        try {
            await prisma.$disconnect();
        } catch {
            console.error("Prisma Client did not disconnect cleanly");
            process.exitCode = 1;
        }
    });
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
