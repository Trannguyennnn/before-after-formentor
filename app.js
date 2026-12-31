const $ = (s) => document.querySelector(s);
const clone = (id) => $(id).content.firstElementChild.cloneNode(true);
const uid = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
        x.toString(16).padStart(2, "0"),
    ).join("");
const pair = () => ({
    id: uid(),
    name: "",
    note: "",
    images: ["", ""],
    comments: [],
});
const preview = new URLSearchParams(location.search).get("screen") === "S001";
const key = location.hash.slice(1) || uid();
const drafts = new Map();
let savedVideos = new Set();
const uploads = new Set();
let data,
    rev = 0,
    dirty = false,
    saving,
    timer,
    toastTimer,
    pending = 0,
    selected,
    stale = false;
let nick = localStorage.getItem("nickname") || "";
const layoutButtons = document.querySelectorAll(".layout-choice button");
function setColumns(columns) {
    $("#reports").classList.toggle("two-up", columns === "2");
    for (const button of layoutButtons) {
        button.setAttribute(
            "aria-pressed",
            String(button.dataset.columns === columns),
        );
    }
}
for (const button of layoutButtons) {
    button.onclick = () => {
        setColumns(button.dataset.columns);
        if (!preview)
            localStorage.setItem("reportColumns", button.dataset.columns);
    };
}
setColumns(
    !preview && localStorage.getItem("reportColumns") === "2" ? "2" : "1",
);
function toast(text) {
    const el = $("#toast");
    el.hidden = false;
    el.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 4200);
}
function warn(text, label, action) {
    const el = $("#notice");
    el.hidden = false;
    el.textContent = text + " ";
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.onclick = action;
    el.append(btn);
}
function stats() {
    const list = data.pairs;
    $("#sample").hidden = preview || list.some((p) => p.images.some(Boolean));
    const media = list.flatMap((p) => p.images).filter(Boolean);
    const count = media.filter(videos.isVideo).length;
    $("#stats").textContent =
        `${list.length} cặp · ${media.length - count} ảnh · ${count} video · ${list.reduce((n, p) => n + p.comments.length, 0)} nhận xét`;
}
function status() {
    $("#status").textContent = pending
        ? "Đang tải tệp…"
        : preview
          ? "Bản thử"
          : dirty || saving
            ? "Chưa lưu"
            : store.shared
              ? "Đã lưu"
              : "Đã lưu trên máy";
}
function changed() {
    dirty = true;
    stats();
    status();
    clearTimeout(timer);
    timer = setTimeout(save, 450);
}
async function save() {
    if (preview) {
        dirty = false;
        return true;
    }
    if (saving) return saving;
    if (stale) return false;
    saving = (async () => {
        try {
            while (dirty) {
                dirty = false;
                const linked = videos.files(data);
                rev = await store.save(key, rev, data);
                for (const src of savedVideos) {
                    if (!linked.has(src)) void videos.remove(key, src);
                }
                savedVideos = linked;
            }
            $("#notice").hidden = true;
            return true;
        } catch (e) {
            dirty = true;
            stale = e.code === "conflict";
            console.warn("Report save failed", e.code || e.name);
            if (stale)
                warn(
                    "Có phiên bản mới. Tải lại sẽ bỏ phần chưa lưu.",
                    "Lưu thành bản riêng",
                    async () => {
                        try {
                            const next = uid();
                            if (videos.files(data).size) {
                                await store.save(next, 0, {
                                    title: data.title,
                                    pairs: [],
                                });
                                await videos.copy(next, data);
                            } else await store.save(next, 0, data);
                            dirty = false;
                            location.replace(location.pathname + "#" + next);
                        } catch {
                            toast(
                                "Không tạo được bản riêng. Kiểm tra kết nối và dung lượng.",
                            );
                        }
                    },
                );
            else
                warn(
                    "Chưa lưu được. Kiểm tra mạng hoặc giảm dung lượng ảnh.",
                    "Thử lại",
                    save,
                );
            return false;
        }
    })();
    const result = await saving;
    saving = null;
    status();
    return result;
}
function refresh() {
    render();
    changed();
}
function bind(el, obj, field) {
    el.value = obj[field];
    el.oninput = () => {
        obj[field] = el.value;
        changed();
    };
}
const mime = /^image\/(png|jpeg|gif|webp)$/;
async function put(p, i, file) {
    const video = ["video/mp4", "video/webm"].includes(file?.type);
    if (!video && !mime.test(file?.type))
        return toast("Chọn PNG, JPEG, GIF, WebP, MP4 hoặc WebM.");
    if (video && file.size > 50 * 1024 * 1024)
        return toast("Video tối đa 50 MiB.");
    const target = p.id + ":" + i;
    if (uploads.has(target)) return toast("Ô này đang tải tệp.");
    if (p.images[i] && !confirm("Thay tệp hiện tại?")) return;
    const previous = p.images[i];
    uploads.add(target);
    pending++;
    status();
    try {
        if (video) {
            await videos.validate(file);
            if (store.shared && !preview) {
                if (!rev && !(await save())) return;
                const src = await videos.upload(key, file);
                if (!data.pairs.includes(p) || p.images[i] !== previous) {
                    await videos.remove(key, src);
                    return;
                }
                savedVideos.add(src);
                p.images[i] = src;
                changed();
                if (await save()) render();
                else {
                    p.images[i] = previous;
                    savedVideos.delete(src);
                    await videos.remove(key, src);
                    stats();
                }
                return;
            }
        }
        const url = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
        if (!video) {
            const img = new Image();
            img.src = url;
            await img.decode();
        }
        if (!data.pairs.includes(p) || p.images[i] !== previous) return;
        p.images[i] = url;
        selected = null;
        refresh();
    } catch (error) {
        console.warn("Media upload failed", error.name);
        toast(
            !video
                ? "Không đọc được ảnh. Chọn tệp khác."
                : error.message === "Unsupported video"
                  ? "Video không tương thích. Thử MP4 H.264 hoặc WebM."
                  : "Tải video thất bại. Kiểm tra kết nối và cấu hình Supabase Video.",
        );
    } finally {
        uploads.delete(target);
        pending--;
        status();
    }
}
function slot(p, i) {
    const el = clone("#slot"),
        btn = el.querySelector(".image"),
        file = el.querySelector("input"),
        src = p.images[i],
        side = i ? "mới" : "cũ";
    el.querySelector("strong").textContent = "Bản " + side;
    el.onpointerenter = () => (selected = [p, i]);
    el.onpointerleave = () => (selected = null);
    el.ondragover = (e) => {
        e.preventDefault();
        el.classList.add("drag");
    };
    el.ondragleave = () => el.classList.remove("drag");
    el.ondrop = (e) => {
        e.preventDefault();
        el.classList.remove("drag");
        put(p, i, e.dataTransfer.files[0]);
    };
    file.onchange = () => {
        put(p, i, file.files[0]);
        file.value = "";
    };
    el.querySelector(".replace").onclick = () => file.click();
    const kind = videos.isVideo(src) ? "video" : "ảnh";
    el.querySelector(".danger").title = "Xóa " + kind;
    el.querySelector(".danger").onclick = () => {
        if (confirm("Xóa " + kind + " " + side + "?")) {
            p.images[i] = "";
            refresh();
        }
    };
    if (videos.isVideo(src)) {
        const wrapper = document.createElement("div");
        wrapper.className = "image clip";
        wrapper.append(
            videos.player(src, "Video bản " + side, (v) => {
                el.classList.toggle("portrait", v.videoHeight > v.videoWidth);
                el.querySelector(".dimensions").textContent =
                    `${v.videoWidth} × ${v.videoHeight} px`;
            }),
        );
        btn.replaceWith(wrapper);
        el.querySelector(".expand").onclick = () =>
            openZoom(p.images, i, p.name);
    } else if (src) {
        const img = new Image();
        img.onload = () => {
            el.classList.toggle(
                "portrait",
                img.naturalHeight > img.naturalWidth,
            );
            el.querySelector(".dimensions").textContent =
                `${img.naturalWidth} × ${img.naturalHeight} px`;
        };
        img.onerror = () => {
            el.querySelector(".dimensions").textContent = "Không tải được ảnh";
        };
        img.src = src;
        img.alt = "Phóng to bản " + side;
        btn.append(img);
        btn.onclick = el.querySelector(".expand").onclick = () =>
            openZoom(p.images, i, p.name);
    } else {
        el.classList.add("empty");
        btn.innerHTML = `<svg viewBox="0 0 32 32"><path d="M28 15v10q0 3-3 3H7q-3 0-3-3V7q0-3 3-3h11M4 23l8-8 5 5 4-4 7 7M25 2v10m-5-5h10"/><circle cx="11" cy="10" r="2"/></svg><b>Thêm ảnh hoặc video ${side}</b>Kéo thả hoặc nhấn để chọn<br>MP4, WebM · Tối đa 50 MiB<br><kbd>Ctrl + V</kbd>`;
        btn.onclick = () => file.click();
    }
    return el;
}
document.addEventListener("paste", (e) => {
    const file = e.clipboardData.files[0];
    if (!file || !data || $("dialog[open]")) return;
    e.preventDefault();
    const target =
        selected ||
        data.pairs
            .map((p) => [p, p.images.indexOf("")])
            .find(([, i]) => i !== -1);
    if (!target) return toast("Thêm cặp hoặc trỏ vào ảnh muốn thay.");
    put(...target, file);
});
function render() {
    selected = null;
    bind($("#title"), data, "title");
    stats();
    $("#pairs").replaceChildren();
    data.pairs.forEach((p, index) => {
        const el = clone("#pair"),
            q = (s) => el.querySelector(s);
        q(".number").textContent = String(index + 1).padStart(2, "0");
        bind(q(".name"), p, "name");
        bind(q(".note"), p, "note");
        const [up, down, swap, remove] = el.querySelectorAll(".row button");
        function move(to) {
            data.pairs.splice(index, 1);
            data.pairs.splice(to, 0, p);
            refresh();
            $("#pairs").children[to].scrollIntoView({ block: "nearest" });
        }
        up.disabled = !index;
        down.disabled = index === data.pairs.length - 1;
        up.onclick = () => move(index - 1);
        down.onclick = () => move(index + 1);
        swap.onclick = () => {
            p.images.reverse();
            refresh();
        };
        remove.onclick = () => {
            if (confirm("Xóa cặp này cùng tệp và nhận xét?")) {
                data.pairs.splice(index, 1);
                drafts.delete(p.id);
                refresh();
            }
        };
        const compare = q(".compare");
        compare.hidden = !p.images.every(Boolean);
        compare.onclick = () => openZoom(p.images, 2, p.name);
        q(".jump span").textContent = p.comments.length
            ? `${p.comments.length} nhận xét`
            : "Nhận xét";
        q(".jump").onclick = () => {
            q("form textarea").focus({ preventScroll: true });
            q("form").scrollIntoView({ block: "center" });
        };
        q(".count").textContent = p.comments.length
            ? `Nhận xét (${p.comments.length})`
            : "Nhận xét";
        q(".grid").prepend(slot(p, 0));
        q(".grid").append(slot(p, 1));
        for (const c of p.comments) {
            const line = document.createElement("p"),
                name = document.createElement("b"),
                time = document.createElement("time");
            name.textContent = c.name;
            time.textContent = new Date(c.at).toLocaleString("vi-VN");
            const avatar = document.createElement("span");
            avatar.className = "avatar";
            avatar.setAttribute("aria-hidden", "true");
            avatar.textContent =
                Array.from(String(c.name))[0]?.toUpperCase() || "?";
            line.append(avatar, name, time, "\n", String(c.text));
            q(".comments").append(line);
        }
        const form = q("form"),
            text = q("form textarea");
        text.value = drafts.get(p.id) || "";
        text.oninput = () => drafts.set(p.id, text.value);
        q(".nick").value = nick;
        q(".nick").oninput = (e) => {
            nick = e.target.value;
            document
                .querySelectorAll(".nick")
                .forEach((input) => (input.value = nick));
        };
        text.onkeydown = (e) => {
            if (e.ctrlKey && e.key === "Enter") {
                e.preventDefault();
                form.requestSubmit();
            }
        };
        form.onsubmit = (e) => {
            e.preventDefault();
            if (!text.value.trim()) return toast("Nhập nội dung nhận xét.");
            localStorage.setItem("nickname", nick);
            p.comments.push({
                name: nick.trim() || "Khách",
                text: text.value.trim(),
                at: Date.now(),
            });
            drafts.delete(p.id);
            refresh();
            $("#pairs").children[index].querySelector("form textarea").focus();
        };
        $("#pairs").append(el);
    });
}
$("#add").onclick = $("#more").onclick = () => {
    data.pairs.push(pair());
    refresh();
    $("#pairs").lastElementChild.scrollIntoView();
    $("#pairs")
        .lastElementChild.querySelector(".name")
        .focus({ preventScroll: true });
};
$("#sample").onclick = () => {
    if (pending || data.pairs.some((p) => p.images.some(Boolean))) return;
    const empty = data.pairs.find(
        (p) => !p.name && !p.note && !p.comments.length && !drafts.get(p.id),
    );
    const sample = empty || pair();
    sample.name = "Màn hình đăng nhập";
    sample.note = "Tăng chiều cao nút Tiếp tục và đổi màu để dễ nhận biết.";
    sample.images = ["screens/0.png", "screens/1.png"];
    if (!empty) data.pairs.push(sample);
    refresh();
    $("#pairs").children[data.pairs.indexOf(sample)].scrollIntoView({
        block: "nearest",
    });
};
$("#share").onclick = async () => {
    if (preview || !store.shared)
        return toast(
            "Chưa thể chia sẻ. Cấu hình Supabase trong config.js theo SUPABASE.md.",
        );
    if (pending) return toast("Đợi tệp tải xong rồi sao chép lại.");
    if (!(await save())) return;
    try {
        await navigator.clipboard.writeText(location.href);
        toast("Đã sao chép. Ai có link cũng có thể xem, sửa và xóa nội dung.");
    } catch {
        prompt("Sao chép link có quyền chỉnh sửa:", location.href);
    }
};
$("#options").onclick = async () => {
    $("#manage").showModal();
    const mb = (n) => (n / 1048576).toFixed(2) + " MiB";
    $("#usage").textContent =
        "Dữ liệu báo cáo (không tính video trên Storage): " +
        mb(new Blob([JSON.stringify(data)]).size);
    $("#quota").textContent = store.shared
        ? "Xem hạn mức dự án trong Supabase Dashboard."
        : "Lưu trong trình duyệt.";
    if (!store.shared && navigator.storage?.estimate) {
        const { usage, quota } = await navigator.storage.estimate();
        $("#quota").textContent = "Trình duyệt còn khoảng " + mb(quota - usage);
    }
};
$("#clear").onclick = () => {
    if (confirm("Xóa tất cả cặp ảnh, video và nhận xét trong báo cáo này?")) {
        data.pairs = [];
        drafts.clear();
        refresh();
        $("#manage").close();
    }
};
$("#newDoc").onclick = async () => {
    if (preview) {
        location.reload();
        return;
    }
    if (await save()) location.assign(location.pathname + "?new=1");
};
function idle() {
    return (
        !dirty &&
        !saving &&
        !pending &&
        !$("dialog[open]") &&
        !document.activeElement.matches("input,textarea")
    );
}
async function poll() {
    if (document.hidden || !idle()) return;
    const old = rev;
    try {
        if ((await store.revision(key)) <= old) return;
        const next = await store.load(key);
        if (idle() && rev === old && next) {
            data = next.data;
            savedVideos = videos.files(data);
            rev = next.rev;
            render();
            status();
            toast("Đã cập nhật thay đổi từ cửa sổ khác.");
        }
    } catch {
        if (!$("#notice").hidden) return;
        console.warn("Report sync unavailable");
        warn("Không đồng bộ được.", "Thử lại", () => {
            $("#notice").hidden = true;
            poll();
        });
    }
}
async function start() {
    if (preview) {
        data = await (
            await fetch(
                "screens/" +
                    (location.search.includes("state=empty")
                        ? "empty"
                        : "default") +
                    ".json",
            )
        ).json();
        data.pairs = data.pairs.map((p) => ({ ...pair(), ...p }));
    } else {
        const last = "last-" + store.shared;
        if (!location.hash && !location.search && localStorage.getItem(last)) {
            location.replace("#" + localStorage.getItem(last));
            return;
        }
        const doc = location.hash ? await store.load(key) : null;
        if (location.hash && !doc) throw Error("Missing");
        history.replaceState(null, "", location.pathname + "#" + key);
        data = doc?.data || {
            title: "Cập nhật giao diện ứng dụng",
            pairs: [pair()],
        };
        rev = doc?.rev || 0;
        savedVideos = videos.files(data);
        localStorage.setItem(last, key);
        if (!doc) changed();
        setInterval(poll, 5000);
    }
    render();
    status();
    $("main").hidden = false;
    $("#notice").hidden = true;
    document
        .querySelectorAll("header button")
        .forEach((b) => (b.disabled = false));
}
window.onhashchange = () => location.reload();
window.onbeforeunload = (e) => {
    if (!preview && (dirty || saving || pending)) {
        e.preventDefault();
        e.returnValue = true;
    }
};
document.addEventListener("visibilitychange", () => {
    if (document.hidden && dirty && !stale) save();
});
start().catch((e) => {
    console.warn("Report open failed", e.name);
    warn(
        "Không mở được báo cáo. Kiểm tra link, mạng hoặc cấu hình rồi tải lại.",
        "Tạo báo cáo mới",
        () => location.assign(location.pathname + "?new=1"),
    );
});
