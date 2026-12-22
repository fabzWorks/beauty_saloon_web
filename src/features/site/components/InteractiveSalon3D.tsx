import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Move3d, RotateCcw } from "lucide-react";
import salonPano from "@/assets/salon-pano.jpg";
import bridalPano from "@/assets/bridal-room-pano.jpg";

type RoomId = "floor" | "bridal";

const panoramaByRoom: Record<RoomId, string> = {
  floor: salonPano,
  bridal: bridalPano,
};

export function InteractiveSalon3D({ room }: { room: RoomId }) {
  const host = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const autoRotateRef = useRef(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = "absolute inset-0 size-full touch-none outline-none";
    renderer.domElement.setAttribute(
      "aria-label",
      "Interactive 360 degree photo view of the salon. Drag to look around and scroll to zoom.",
    );
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(72, 1, 0.01, 10);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, -1);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 0.42;
    controlsRef.current = controls;

    const texture = new THREE.TextureLoader().load(
      panoramaByRoom[room],
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.mapping = THREE.EquirectangularReflectionMapping;
        scene.background = loaded;
      },
      undefined,
      () => setWebglError(true),
    );
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = texture;

    function resize() {
      const width = element.clientWidth || 1;
      const height = element.clientHeight || 1;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      camera.fov = THREE.MathUtils.clamp(camera.fov + event.deltaY * 0.025, 42, 92);
      camera.updateProjectionMatrix();
    }
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    let frame = 0;
    let disposed = false;
    let visible = false;
    function animate() {
      if (disposed || !visible) return;
      controls.update();
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(animate);
    }
    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              visible = Boolean(entry?.isIntersecting);
              if (visible && frame === 0) animate();
              if (!visible && frame !== 0) {
                window.cancelAnimationFrame(frame);
                frame = 0;
              }
            },
            { rootMargin: "120px" },
          )
        : null;
    if (visibilityObserver) visibilityObserver.observe(element);
    else {
      visible = true;
      animate();
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      visibilityObserver?.disconnect();
      renderer.domElement.removeEventListener("wheel", onWheel);
      controls.dispose();
      controlsRef.current = null;
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [room]);

  return (
    <div className="relative isolate h-[340px] overflow-hidden rounded-3xl border border-border bg-[#f6eee9] shadow-lift sm:h-[440px] lg:h-[520px]">
      {!webglError ? (
        <div ref={host} className="absolute inset-0" />
      ) : (
        <img
          src={panoramaByRoom[room]}
          alt={
            room === "floor"
              ? "Panoramic view of the salon styling floor"
              : "Panoramic view of the private bridal room"
          }
          className="absolute inset-0 size-full object-cover"
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black/65 via-black/20 to-transparent p-4 text-white sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="rounded-2xl border border-white/20 bg-black/35 p-3 backdrop-blur-md sm:p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-100">
            Real salon · 360° view
          </p>
          <p className="mt-1 text-xs leading-5 text-white/85 sm:text-sm">
            Drag to look around · scroll to zoom
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3 py-2 text-[11px] backdrop-blur-md sm:text-xs">
            <Move3d className="size-4" aria-hidden /> Look around
          </span>
          <button
            type="button"
            onClick={() => setAutoRotate((value) => !value)}
            className="pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-full border border-white/30 bg-black/40 px-3 text-xs font-medium backdrop-blur-md transition hover:bg-black/60"
            aria-pressed={autoRotate}
          >
            <RotateCcw className="size-4" aria-hidden />
            {autoRotate ? "Pause" : "Auto rotate"}
          </button>
        </div>
      </div>
      <span className="absolute right-3 top-3 rounded-full border border-white/70 bg-white/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground shadow-sm">
        Photo-real 360°
      </span>
    </div>
  );
}
