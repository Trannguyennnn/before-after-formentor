import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import assert from "node:assert/strict";
const server = createServer((req, res) => {
    const path =
        new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    const mime = {
        ".js": "text/javascript",
        ".json": "application/json",
        ".png": "image/png",
        ".html": "text/html",
        ".css": "text/css",
    }[extname(path)];
    try {
        if (!mime || !/^([\w-]+\/)*[\w.-]+$/.test(path)) throw Error();
        // Never send generated test reports to the configured Supabase project.
        const file =
            path === "config.js"
                ? "globalThis.storeConfig = {};"
                : readFileSync(path);
        res.writeHead(200, { "Content-Type": mime + "; charset=utf-8" });
        res.end(file);
    } catch {
        res.writeHead(404);
        res.end();
    }
});
const browser = await chromium.launch({ channel: "chrome" });
try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const errors = [];
    async function page() {
        const p = await browser.newPage({
            viewport: { width: 1440, height: 900 },
            permissions: ["clipboard-read", "clipboard-write"],
        });
        p.setDefaultTimeout(5000);
        p.on("pageerror", (e) => errors.push(e.message));
        return p;
    }
    const p = await page();
    await p.goto(url);
    await p.waitForSelector("main");
    assert.equal((await p.locator(".image").first().boundingBox()).width, 640);
    async function paste(i) {
        await p.mouse.move(1, 1);
        await p.evaluate(async (i) => {
            const canvas = document.createElement("canvas");
            canvas.width = 880;
            canvas.height = 620;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#f1f5fa";
            ctx.fillRect(0, 0, 880, 620);
            ctx.fillStyle = i ? "#2563eb" : "#526077";
            ctx.fillRect(180, 420, 520, i ? 82 : 55);
            ctx.font = "bold 40px Arial";
            ctx.fillText("Đăng nhập", 180, 125);
            ctx.font = "26px Arial";
            ctx.fillText("Email", 180, 210);
            ctx.fillText("Mật khẩu", 180, 320);
            ctx.fillStyle = "white";
            ctx.fillRect(180, 225, 520, 58);
            ctx.fillRect(180, 335, 520, 58);
            ctx.fillText("Tiếp tục", 395, i ? 470 : 457);
            const blob = await new Promise((r) => canvas.toBlob(r));
            const dt = new DataTransfer();
            dt.items.add(new File([blob], "demo.png", { type: "image/png" }));
            document.dispatchEvent(
                new ClipboardEvent("paste", { clipboardData: dt }),
            );
        }, i);
        await p.locator(".image img").nth(i).waitFor();
    }
    await paste(0);
    await paste(1);
    for (const [i, src] of (
        await p
            .locator(".image img")
            .evaluateAll((imgs) => imgs.map((img) => img.src))
    ).entries())
        writeFileSync(
            "screens/" + i + ".png",
            Buffer.from(src.split(",")[1], "base64"),
        );
    await p.fill(".name", "Màn hình đăng nhập");
    await p.fill("form textarea", "Test");
    await p.press("form textarea", "Control+Enter");
    await p.waitForSelector(".comments p");
    await p.waitForTimeout(700);
    await p.reload();
    await p.waitForSelector(".comments p");
    await p.click(".image");
    await p.getByText("Song song", { exact: true }).click();
    await p.waitForSelector("#views div:nth-child(2) img");
    await p.keyboard.press("Escape");
    console.log("Desktop, paste, reload, comment, zoom OK");
    await p.click("#add");
    await p.locator(".name").last().fill("Trang chủ");
    await p.locator('[title="Di chuyển lên"]').last().click();
    assert.equal(
        await p.locator("section").last().locator(".comments p").count(),
        1,
    );
    await p.waitForTimeout(650);
    await p.goto(url + "?new=1");
    await p.click("#sample");
    await p.waitForFunction(() =>
        [...document.querySelectorAll(".dimensions")].every((d) =>
            d.textContent.includes("880"),
        ),
    );
    await p.click(".compare");
    await p.waitForSelector("#views div:nth-child(2) img");
    await p.keyboard.press("Escape");
    await p.click(".jump");
    assert(
        await p.evaluate(() => document.activeElement.matches("form textarea")),
    );
    await p.waitForTimeout(650);
    console.log("Sample, dimensions, comparison, comment focus, reorder OK");
    await p.goto(url + "?new=1");
    const portrait = await p.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 377;
        canvas.height = 787;
        return canvas.toDataURL().split(",")[1];
    });
    for (const i of [0, 1]) {
        await p
            .locator("input[type=file]")
            .nth(i)
            .setInputFiles({
                name: "phone.png",
                mimeType: "image/png",
                buffer: Buffer.from(portrait, "base64"),
            });
        await p.locator(".portrait img").nth(i).waitFor();
    }
    for (const [width, height] of [
        [1366, 768],
        [1440, 900],
        [1920, 1200],
    ]) {
        await p.setViewportSize({ width, height });
        await p.evaluate(() => scrollTo(0, 0));
        const boxes = await p
            .locator(".portrait img")
            .evaluateAll((imgs) =>
                imgs.map((img) => img.getBoundingClientRect().toJSON()),
            );
        console.log(height, boxes[0].width, boxes[0].height, boxes[0].bottom);
        assert.equal(boxes.length, 2);
        for (const box of boxes) {
            assert(
                box.bottom <= height && box.width <= 377 && box.height <= 787,
            );
            assert(Math.abs(box.width / box.height - 377 / 787) < 0.001);
        }
    }
    await p.waitForTimeout(650);
    await p.click('[data-columns="2"]');
    assert((await p.locator("#more").boundingBox()).x > 900);
    await p.click("#more");
    for (const i of [2, 3]) {
        await p
            .locator("input[type=file]")
            .nth(i)
            .setInputFiles({
                name: "phone.png",
                mimeType: "image/png",
                buffer: Buffer.from(portrait, "base64"),
            });
        await p.locator(".portrait img").nth(i).waitFor();
    }
    await p.locator("form textarea").last().fill("Nháp");
    for (const width of [1200, 1366, 1440, 1920]) {
        await p.setViewportSize({ width, height: 800 });
        await p.evaluate(() => scrollTo(0, 0));
        const boxes = await p
            .locator(".portrait img")
            .evaluateAll((imgs) =>
                imgs.map((img) => img.getBoundingClientRect().toJSON()),
            );
        assert.equal(boxes.length, 4);
        assert(
            boxes.every(
                (b, i) =>
                    b.top === boxes[0].top &&
                    b.bottom <= 800 &&
                    (!i || b.left >= boxes[i - 1].right),
            ),
        );
        assert(
            await p.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
            ),
        );
    }
    await p.click('[data-columns="1"]');
    assert.equal(await p.locator("form textarea").last().inputValue(), "Nháp");
    await p.click('[data-columns="2"]');
    await p.waitForTimeout(650);
    await p.reload();
    await p.waitForSelector(".two-up section:nth-child(2)");
    await p.setViewportSize({ width: 1100, height: 800 });
    assert.equal(
        await p
            .locator("#pairs")
            .evaluate((el) => getComputedStyle(el).display),
        "block",
    );
    console.log("Two pairs per row, draft, reload and narrow fallback OK");
    const spec = JSON.parse(readFileSync("screens/S001.json"));
    for (const state of spec.states)
        for (const { width, height, id } of JSON.parse(
            readFileSync("prototype.json"),
        ).viewports) {
            await p.setViewportSize({ width, height });
            await p.goto(url + "?screen=S001&state=" + state.id);
            await p.waitForSelector("main");
            assert(
                await p.evaluate(
                    () => document.documentElement.scrollWidth <= innerWidth,
                ),
            );
            if (state.id === "default")
                await p.waitForFunction(
                    () =>
                        document.images.length === 2 &&
                        [...document.images].every(
                            (img) => img.naturalWidth > 0,
                        ),
                );
            const path = "captures/S001/" + state.id + "/" + id + ".png";
            await p.screenshot({ path });
            state.captures[id] = {
                status: "captured",
                path,
                version: spec.version,
            };
        }
    writeFileSync("screens/S001.json", JSON.stringify(spec, null, 2));
    for (const mode of ["focus", "compare", "states"]) {
        await p.goto(
            url + "viewer.html?screen=S001&state=default&mode=" + mode,
        );
        await p.waitForTimeout(900);
        console.log(
            mode,
            p
                .frames()
                .slice(1)
                .map((f) => f.url()),
        );
        await p.frameLocator("iframe").first().locator("main").waitFor();
    }
    await p.goto(url + "?screen=S001&state=empty");
    const clip = Buffer.from(
        await p.evaluate(async () => {
            const canvas = document.createElement("canvas");
            canvas.width = 160;
            canvas.height = 240;
            const context = canvas.getContext("2d");
            document.body.prepend(canvas);
            const stream = canvas.captureStream(20);
            const recorder = new MediaRecorder(stream, {
                mimeType: "video/webm;codecs=vp8",
            });
            const chunks = [];
            recorder.ondataavailable = (e) => chunks.push(e.data);
            const stopped = new Promise(
                (resolve) => (recorder.onstop = resolve),
            );
            recorder.start();
            for (let i = 0; i < 30; i++) {
                context.fillStyle = i % 2 ? "red" : "blue";
                context.fillRect(0, 0, 160, 240);
                stream.getVideoTracks()[0].requestFrame();
                await new Promise((r) => setTimeout(r, 50));
            }
            recorder.stop();
            await stopped;
            stream.getTracks().forEach((t) => t.stop());
            return [...new Uint8Array(await new Blob(chunks).arrayBuffer())];
        }),
    );
    assert(clip.length > 200, "Missing WebM test frames: " + clip.length);
    const videoFile = {
        name: "test.webm",
        mimeType: "video/webm",
        buffer: clip,
    };
    async function playing(t) {
        await t.waitForFunction(() => {
            const v = document.querySelector(".clip video");
            return (
                v &&
                v.autoplay &&
                v.loop &&
                v.muted &&
                !v.paused &&
                v.currentTime > 0
            );
        });
    }
    await p.goto(url + "?new=1");
    await p.locator("input[type=file]").first().setInputFiles(videoFile);
    await playing(p);
    await p.waitForTimeout(700);
    await p.reload();
    await playing(p);
    await p.waitForFunction(() => {
        const v = document.querySelector(".clip video");
        const before = Number(v.dataset.last || 0);
        v.dataset.last = String(v.currentTime);
        return before > 0.5 && v.currentTime < before && !v.paused;
    });
    console.log("Local video autoplay, loop and reload OK");
    let doc = null;
    const operations = [];
    async function remote() {
        const t = await page();
        await t.route("**/config.js", (r) =>
            r.fulfill({
                contentType: "text/javascript",
                body: 'globalThis.storeConfig={url:location.origin,publishableKey:"mock"}',
            }),
        );
        await t.route("**/functions/v1/report-video", (r) => {
            const { op, file } = r.request().postDataJSON();
            operations.push(op);
            if (op === "remove") assert(!JSON.stringify(doc).includes(file));
            return r.fulfill({ json: { url: url + "signed/" + file } });
        });
        await t.route("**/signed/*", (r) => {
            if (r.request().method() === "PUT") {
                assert(r.request().postDataBuffer().includes(clip));
                return r.fulfill({ json: {} });
            }
            return r.fulfill({ contentType: "video/webm", body: clip });
        });
        await t.route("**/rpc/*", (r) => {
            const { p_data, p_rev } = r.request().postDataJSON();
            const op = r.request().url().split("_").pop();
            let result = doc?.rev || 0;
            if (op === "load") result = doc;
            if (op === "save") {
                if (p_rev === result) {
                    doc = { data: p_data, rev: ++result };
                } else result = 0;
            }
            return r.fulfill({ json: result });
        });
        return t;
    }
    const a = await remote(),
        b = await remote();
    await a.goto(url);
    await a.fill("#title", "Report");
    await a.click("#share");
    await a.waitForSelector("#toast");
    const link = await a.evaluate(() => navigator.clipboard.readText());
    assert.equal(link, a.url());
    await b.goto(link);
    await b.waitForSelector("main");
    assert.equal(await b.inputValue("#title"), "Report");
    await b.fill(".note", "mentor");
    await b.waitForTimeout(750);
    await a.bringToFront();
    await a.evaluate(() => poll());
    assert.equal(await a.inputValue(".note"), "mentor");
    await a.locator("input[type=file]").first().setInputFiles(videoFile);
    await playing(a);
    assert.match(doc.data.pairs[0].images[0], /^video:[0-9a-f]{32}\.webm$/);
    await b.bringToFront();
    await b.reload();
    await playing(b);
    await b.locator("input[type=file]").last().setInputFiles("screens/1.png");
    await b.click(".compare");
    await b.waitForSelector("#views video");
    await b.waitForSelector("#views img");
    await b.keyboard.press("Escape");
    b.once("dialog", (d) => d.accept());
    await b.locator(".slot").first().hover();
    await b.click('[title="Xóa video"]');
    await b.waitForTimeout(800);
    assert(operations.includes("remove"));
    console.log("Shared upload, replay, mixed media and cleanup OK");
    assert.deepEqual(errors, []);
    console.log("Shared edit via mock RPC OK");
} finally {
    await browser.close();
    server.close();
}
