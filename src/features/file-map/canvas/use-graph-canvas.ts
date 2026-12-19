import { useCallback, useEffect, useRef } from "react";
import { wantsLessMotion } from "../../../lib/motion/motion";
import type { MapNode } from "../../../lib/types";
import { useSettingsStore } from "../../../stores/settings-store";
import type { VisibleGraph } from "../model/filter-graph";
import { createLayout, settleLayout, stepLayout, type ForceLayout } from "../model/force-layout";
import { fitBounds, zoomAtPoint, type Camera } from "../model/viewport";
import { attachCanvasEvents } from "./attach-canvas-events";
import { drawGraph, readMapPalette, type MapPalette } from "./draw-graph";

interface UseGraphCanvasOptions {
  graph: VisibleGraph;
  resetKey: string;
  selectedId: number | null;
  onOpenNode: (node: MapNode, beside: boolean) => void;
}

const INITIAL_WARMUP_STEPS = 75;

export function useGraphCanvas({ graph, resetKey, selectedId, onOpenNode }: UseGraphCanvasOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useSettingsStore((state) => state.theme);
  const accent = useSettingsStore((state) => state.accent);
  const graphRef = useRef(graph);
  const selectedIdRef = useRef(selectedId);
  const openNodeRef = useRef(onOpenNode);
  const layoutRef = useRef<ForceLayout>(createLayout([], []));
  const cameraRef = useRef<Camera>({ x: 0, y: 0, scale: 1 });
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const hoveredIdRef = useRef<number | null>(null);
  const paletteRef = useRef<MapPalette | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastResetKeyRef = useRef("");

  graphRef.current = graph;
  selectedIdRef.current = selectedId;
  openNodeRef.current = onOpenNode;

  const renderFrame = useCallback(() => {
    rafRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height, dpr } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    const layout = layoutRef.current;
    const stillActive = layout.active && !wantsLessMotion() ? stepLayout(layout) : false;
    const palette = paletteRef.current ?? readMapPalette(canvas);
    paletteRef.current = palette;

    drawGraph(ctx, {
      width,
      height,
      dpr,
      camera: cameraRef.current,
      graph: graphRef.current,
      layout,
      hoveredId: hoveredIdRef.current,
      selectedId: selectedIdRef.current,
      palette,
    });

    if (stillActive) rafRef.current = requestAnimationFrame(renderFrame);
  }, []);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(renderFrame);
  }, [renderFrame]);

  const fitToView = useCallback(() => {
    const { width, height } = sizeRef.current;
    cameraRef.current = fitBounds(layoutRef.current.nodes, width, height);
    scheduleDraw();
  }, [scheduleDraw]);

  const zoomBy = useCallback(
    (factor: number) => {
      const { width, height } = sizeRef.current;
      cameraRef.current = zoomAtPoint(cameraRef.current, factor, width / 2, height / 2, width, height);
      scheduleDraw();
    },
    [scheduleDraw],
  );

  useEffect(() => {
    if (canvasRef.current) paletteRef.current = readMapPalette(canvasRef.current);
    scheduleDraw();
  }, [theme, accent, selectedId, scheduleDraw]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      if (canvasRef.current) paletteRef.current = readMapPalette(canvasRef.current);
      scheduleDraw();
    };
    media.addEventListener("change", onSchemeChange);
    return () => media.removeEventListener("change", onSchemeChange);
  }, [scheduleDraw]);

  useEffect(() => {
    const isFreshScope = lastResetKeyRef.current !== resetKey;
    const previous = isFreshScope ? undefined : layoutRef.current.nodes;
    const next = createLayout(graph.nodes, graph.edges, previous);
    if (wantsLessMotion()) {
      settleLayout(next);
    } else if (isFreshScope && next.nodes.length > 0) {
      for (let i = 0; i < INITIAL_WARMUP_STEPS && next.active; i++) stepLayout(next);
    }
    layoutRef.current = next;
    if (isFreshScope && next.nodes.length > 0) {
      lastResetKeyRef.current = resetKey;
      const { width, height } = sizeRef.current;
      cameraRef.current = fitBounds(next.nodes, width, height);
    } else if (next.nodes.length === 0) {
      lastResetKeyRef.current = "";
    }
    if (hoveredIdRef.current !== null && !next.indexById.has(hoveredIdRef.current)) {
      hoveredIdRef.current = null;
    }
    scheduleDraw();
  }, [graph, resetKey, scheduleDraw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(0, Math.floor(rect.width));
      const height = Math.max(0, Math.floor(rect.height));
      if (sizeRef.current.width === width && sizeRef.current.height === height && sizeRef.current.dpr === dpr) return;
      const wasZero = sizeRef.current.width === 0 && width > 0;
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      paletteRef.current = readMapPalette(canvas);
      if (wasZero && layoutRef.current.nodes.length > 0) {
        cameraRef.current = fitBounds(layoutRef.current.nodes, width, height);
      }
      scheduleDraw();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    const detach = attachCanvasEvents({
      canvas,
      graphRef,
      layoutRef,
      cameraRef,
      sizeRef,
      hoveredIdRef,
      openNodeRef,
      scheduleDraw,
      fitToView,
    });

    return () => {
      observer.disconnect();
      detach();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [fitToView, scheduleDraw]);

  return { canvasRef, zoomBy, fitToView };
}
