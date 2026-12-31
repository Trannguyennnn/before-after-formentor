function openZoom(images, side, name) {
    document.querySelector("#zoomTitle").textContent =
        name || "So sánh giao diện";
    const dialog = document.querySelector("#zoom"),
        views = dialog.querySelector("#views");
    const [old, fresh, both, close, minus, plus, fit, actual] =
        dialog.querySelectorAll("button");
    let scale = null,
        mode = side,
        x = 0.5,
        y = 0.5,
        drag;
    function layout() {
        const panes = [...views.children];
        if (!panes.length || panes.some((p) => !p.firstChild.naturalWidth))
            return;
        const size =
            scale ??
            Math.min(
                1,
                ...panes.flatMap((p) => [
                    p.clientWidth / p.firstChild.naturalWidth,
                    p.clientHeight / p.firstChild.naturalHeight,
                ]),
            );
        for (const p of panes) {
            p.firstChild.style.width = p.firstChild.naturalWidth * size + "px";
            p.scrollLeft = x * p.scrollWidth - p.clientWidth / 2;
            p.scrollTop = y * p.scrollHeight - p.clientHeight / 2;
        }
        dialog.querySelector("output").textContent =
            Math.round(size * 100) + "%";
        minus.disabled = size <= 0.25;
        plus.disabled = size >= 4;
    }
    function show(next) {
        if (next !== 2 && !images[next]) return;
        mode = next;
        views.replaceChildren();
        [old, fresh, both].forEach((btn, i) => {
            btn.disabled = i === 2 ? !images.every(Boolean) : !images[i];
            btn.setAttribute("aria-pressed", i === mode);
            btn.onclick = () => show(i);
        });
        const hasVideo = images.some(
            (src, i) => (mode === 2 || mode === i) && videos.isVideo(src),
        );
        dialog.lastElementChild.hidden = hasVideo;
        views.classList.toggle("with-video", hasVideo);
        images.forEach((src, i) => {
            if (mode !== 2 && mode !== i) return;
            const pane = document.createElement("div");
            if (hasVideo) {
                const label = i ? "Bản mới" : "Bản cũ";
                if (videos.isVideo(src))
                    pane.append(videos.player(src, label, () => {}));
                else {
                    const image = new Image();
                    image.alt = label;
                    image.src = src;
                    pane.append(image);
                }
                views.append(pane);
                return;
            }
            const img = new Image();
            img.draggable = false;
            img.alt = i ? "Bản mới" : "Bản cũ";
            img.onload = layout;
            img.src = src;
            pane.append(img);
            views.append(pane);
            pane.onpointerdown = (e) => {
                pane.setPointerCapture(e.pointerId);
                drag = [
                    e.clientX + pane.scrollLeft,
                    e.clientY + pane.scrollTop,
                ];
            };
            pane.onlostpointercapture = () => (drag = null);
            pane.onpointermove = (e) => {
                if (drag) {
                    pane.scrollLeft = drag[0] - e.clientX;
                    pane.scrollTop = drag[1] - e.clientY;
                }
            };
            pane.onscroll = () => {
                if (!pane.isConnected) return;
                if (pane.scrollWidth > pane.clientWidth)
                    x =
                        (pane.scrollLeft + pane.clientWidth / 2) /
                        pane.scrollWidth;
                if (pane.scrollHeight > pane.clientHeight)
                    y =
                        (pane.scrollTop + pane.clientHeight / 2) /
                        pane.scrollHeight;
                for (const other of views.children)
                    if (other !== pane) {
                        const dx =
                                x * other.scrollWidth - other.clientWidth / 2,
                            dy =
                                y * other.scrollHeight - other.clientHeight / 2;
                        if (Math.abs(other.scrollLeft - dx) > 1)
                            other.scrollLeft = dx;
                        if (Math.abs(other.scrollTop - dy) > 1)
                            other.scrollTop = dy;
                    }
            };
        });
        layout();
    }
    function zoom(delta) {
        scale = Math.min(
            4,
            Math.max(
                0.25,
                (scale ??
                    parseInt(dialog.querySelector("output").textContent) /
                        100) + delta,
            ),
        );
        layout();
    }
    minus.onclick = () => zoom(-0.25);
    plus.onclick = () => zoom(0.25);
    actual.onclick = () => {
        scale = 1;
        layout();
    };
    fit.onclick = () => {
        scale = null;
        x = y = 0.5;
        layout();
    };
    close.onclick = () => dialog.close();
    dialog.onkeydown = (e) => {
        if (e.target.tagName === "VIDEO") return;
        if (e.key === "ArrowLeft") show(0);
        if (e.key === "ArrowRight") show(1);
    };
    const observer = new ResizeObserver(layout);
    observer.observe(views);
    dialog.onclose = () => {
        observer.disconnect();
        views.replaceChildren();
    };
    dialog.showModal();
    show(side);
}
