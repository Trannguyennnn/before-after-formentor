const videos = (() => {
    const cache = new Map();
    const isVideo = (src) =>
        typeof src === "string" &&
        /^(video:[a-f0-9]{32}\.(mp4|webm)$|data:video\/(mp4|webm);base64,)/.test(
            src,
        );
    const files = (report) =>
        new Set(
            report.pairs
                .flatMap((p) => p.images)
                .filter((s) => isVideo(s) && s.startsWith("video:")),
        );
    async function request(reportKey, op, src) {
        const response = await fetch(
            storeConfig.url.replace(/\/$/, "") + "/functions/v1/report-video",
            {
                method: "POST",
                headers: {
                    apikey: storeConfig.publishableKey,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    key: reportKey,
                    op,
                    file: src.slice(6),
                }),
            },
        );
        if (!response.ok) throw Error(`Video ${op}: HTTP ${response.status}`);
        return (await response.json()).url;
    }
    async function upload(reportKey, file) {
        const src = "video:" + uid() + "." + file.type.split("/")[1];
        const url = await request(reportKey, "upload", src);
        const body = new FormData();
        body.append("cacheControl", "3600");
        body.append("", file, src.slice(6));
        const result = await fetch(url, {
            method: "PUT",
            headers: { apikey: storeConfig.publishableKey },
            body,
        });
        if (!result.ok) throw Error(`Video upload: HTTP ${result.status}`);
        return src;
    }
    function resolve(src) {
        if (src.startsWith("data:")) return src;
        if (!cache.has(src) || cache.get(src).expires < Date.now()) {
            const url = request(key, "read", src).catch((error) => {
                cache.delete(src);
                throw error;
            });
            cache.set(src, { url, expires: Date.now() + 5 * 3600_000 });
        }
        return cache.get(src).url;
    }
    async function remove(reportKey, src) {
        cache.delete(src);
        try {
            await request(reportKey, "remove", src);
        } catch {
            console.warn("Video cleanup failed");
            toast("Không dọn được video cũ. Kiểm tra Storage.");
        }
    }
    async function copy(reportKey, report) {
        const clone = structuredClone(report);
        const uploaded = [];
        try {
            for (const src of files(clone)) {
                const result = await fetch(await resolve(src));
                if (!result.ok) throw Error("Video copy failed");
                const target = await upload(reportKey, await result.blob());
                uploaded.push(target);
                for (const p of clone.pairs)
                    p.images = p.images.map((s) => (s === src ? target : s));
            }
            await store.save(reportKey, 1, clone);
        } catch (error) {
            await Promise.all(uploaded.map((s) => remove(reportKey, s)));
            throw error;
        }
    }
    function player(src, label, loaded) {
        const v = document.createElement("video");
        v.setAttribute("aria-label", label);
        v.autoplay =
            v.loop =
            v.muted =
            v.defaultMuted =
            v.playsInline =
            v.controls =
                true;
        v.onloadedmetadata = () => loaded(v);
        function fail() {
            if (!v.isConnected) return;
            const retry = document.createElement("button");
            retry.textContent = "Video chưa phát được · Thử lại";
            retry.onclick = () => {
                cache.delete(src);
                retry.replaceWith(player(src, label, loaded));
            };
            v.replaceWith(retry);
            console.warn("Video playback failed", v.error?.code);
        }
        v.onerror = fail;
        Promise.resolve(resolve(src))
            .then((url) => {
                if (v.isConnected) v.src = url;
            })
            .catch(fail);
        return v;
    }
    function validate(file) {
        return new Promise((resolve, reject) => {
            const v = document.createElement("video");
            const url = URL.createObjectURL(file);
            const done = (ok) => {
                URL.revokeObjectURL(url);
                ok ? resolve() : reject(Error("Unsupported video"));
            };
            v.onloadedmetadata = () => done(v.videoWidth > 0);
            v.onerror = () => done(false);
            v.preload = "metadata";
            v.src = url;
        });
    }
    return { isVideo, files, upload, remove, copy, player, validate };
})();
