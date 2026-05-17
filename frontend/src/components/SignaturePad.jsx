import { useEffect, useRef } from "react";
import { Eraser } from "lucide-react";

export function SignaturePad({ id, label, value, onChange }) {
    const canvasRef = useRef(null);
    const drawing = useRef(false);
    const last = useRef(null);
    const initial = useRef(value);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const sx = canvas.width / rect.width;
            const sy = canvas.height / rect.height;
            if (e.touches && e.touches.length) {
                const t = e.touches[0];
                return { x: (t.clientX - rect.left) * sx, y: (t.clientY - rect.top) * sy };
            }
            return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
        };

        const start = (e) => {
            e.preventDefault();
            drawing.current = true;
            last.current = getPos(e);
        };
        const move = (e) => {
            if (!drawing.current) return;
            e.preventDefault();
            const ctx = canvas.getContext("2d");
            const p = getPos(e);
            ctx.beginPath();
            ctx.strokeStyle = "#0F172A";
            ctx.lineWidth = 2.5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            if (last.current) {
                ctx.moveTo(last.current.x, last.current.y);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
            }
            last.current = p;
        };
        const end = () => {
            if (!drawing.current) return;
            drawing.current = false;
            last.current = null;
            onChange(canvas.toDataURL("image/png"));
        };

        canvas.addEventListener("mousedown", start);
        canvas.addEventListener("mousemove", move);
        window.addEventListener("mouseup", end);
        canvas.addEventListener("touchstart", start, { passive: false });
        canvas.addEventListener("touchmove", move, { passive: false });
        canvas.addEventListener("touchend", end);

        return () => {
            canvas.removeEventListener("mousedown", start);
            canvas.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", end);
            canvas.removeEventListener("touchstart", start);
            canvas.removeEventListener("touchmove", move);
            canvas.removeEventListener("touchend", end);
        };
    }, [onChange]);

    // Load initial value on mount
    useEffect(() => {
        const canvas = canvasRef.current;
        const v = initial.current;
        if (!canvas || !v) return;
        const ctx = canvas.getContext("2d");
        const img = new Image();
        img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = v;
    }, []);

    const clear = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
        onChange("");
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label className="tiny-label" htmlFor={id}>
                    {label}
                </label>
                <button
                    type="button"
                    onClick={clear}
                    className="text-xs text-zinc-500 hover:text-red-600 inline-flex items-center gap-1 px-2 py-1 rounded"
                    data-testid={`btn-clear-${id}`}
                >
                    <Eraser className="h-3.5 w-3.5" />
                    Löschen
                </button>
            </div>
            <canvas
                ref={canvasRef}
                id={id}
                width={600}
                height={160}
                className="signature-canvas"
                data-testid={`signature-${id}`}
            />
            {value && <p className="text-xs text-emerald-600">✓ Unterschrift vorhanden</p>}
        </div>
    );
}
