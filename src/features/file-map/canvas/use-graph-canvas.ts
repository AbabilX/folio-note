import { useCallback, useEffect, useRef, useState } from "react";
import { wantsLessMotion } from "../../../lib/motion/motion";
import type { MapNode } from "../../../lib/types";
import { useSettingsStore } from "../../../stores/settings-store";
import { cameraForNode, stepCamera } from "../model/camera-motion";
import type { VisibleGraph } from "../model/filter-graph";
import { createLayout, settleLayout, stepLayout, type ForceLayout } from "../model/force-layout";
import { fitBounds, zoomAtPoint, type Camera } from "../model/viewport";
import { attachCanvasEvents } from "./attach-canvas-events";
import { drawGraph, readMapPalette, type MapPalette } from "./draw-graph";

interface UseGraphCanvasOptions {
  graph: VisibleGraph;
  resetKey: string;
  selectedId: number | null;
  searchTargetId: number | null;
  spaceTints: Map<number, string> | null;
  onOpenNode: (node: MapNode, beside: boolean) => void;
  onFocusNode: (node: MapNode) => void;
  onContextNode: (node: MapNode, at: { x: number; y: number }) => void;
}

const INITIAL_WARMUP_STEPS = 75;

export function useGraphCanvas(options: UseGraphCanvasOptions) {
  const { graph, resetKey, selectedId, searchTargetId, spaceTints, onOpenNode, onFocusNode, onContextNode } = options;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useSettingsStore((state) => state.theme);
  const accent = useSettingsStore((state) => state.accent);
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const graphRef = useRef(graph);
  const selectedIdRef = useRef(selectedId);
  const searchTargetRef = useRef(searchTargetId);
  const spaceTintsRef = useRef(spaceTints);
  const openNodeRef = useRef(onOpenNode);
  const focusNodeRef = useRef(onFocusNode);
  const contextNodeRef = useRef(onContextNode);
  const layoutRef = useRef<ForceLayout>(createLayout([], []));
  const cameraRef = useRef<Camera>({ x: 0, y: 0, scale: 1 });
  const targetCameraRef = useRef<Camera | null>(null);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const hoveredIdRef = useRef<number | null>(null);
  const paletteRef = useRef<MapPalette | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastResetKeyRef = useRef("");

  graphRef.current = graph;
  selectedIdRef.current = selectedId;
  searchTargetRef.current = searchTargetId;
  spaceTintsRef.current = spaceTints;
  openNodeRef.current = onOpenNode;
  focusNodeRef.current = onFocusNode;
  contextNodeRef.current = onContextNode;

  const renderFrame = useCallback(() => {
    rafRef.current = null;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const { width, height, dpr } = sizeRef.current;
    if (!canvas || !ctx || width <= 0 || height <= 0) return;

    const lessMotion = wantsLessMotion();
    const layout = layoutRef.current;
    const layoutMoving = layout.active && !lessMotion ? stepLayout(layout) : false;

    let cameraMoving = false;
    if (targetCameraRef.current) {
      const next = stepCamera(cameraRef.current, targetCameraRef.current, lessMotion);
      cameraRef.current = next.camera;
      if (next.done) targetCameraRef.current = null;
      else cameraMoving = true;
    }

    const palette = paletteRef.current ?? readMapPalette(canvas);
    paletteRef.current = palette;
    drawGraph(ctx, {
      width, height, dpr, camera: cameraRef.current, graph: graphRef.current, layout,
      hoveredId: hoveredIdRef.current, selectedId: selectedIdRef.current,
      searchTargetId: searchTargetRef.current, spaceTints: spaceTintsRef.current, palette,
    });
    if (layoutMoving || cameraMoving) rafRef.current = requestAnimationFrame(renderFrame);
  }, []);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(renderFrame);
  }, [renderFrame]);

  const animateTo = useCallback((target: Camera, instant = false) => {
    if (instant || wantsLessMotion()) {
      cameraRef.current = target;
      targetCameraRef.current = null;
    } else {
      targetCameraRef.current = target;
    }
    scheduleDraw();
  }, [scheduleDraw]);

  const fitToView = useCallback((instant = false) => {
    const { width, height } = sizeRef.current;
    animateTo(fitBounds(layoutRef.current.nodes, width, height), instant);
  }, [animateTo]);

  const zoomBy = useCallback((factor: number) => {
    const { width, height } = sizeRef.current;
    const base = targetCameraRef.current ?? cameraRef.current;
    animateTo(zoomAtPoint(base, factor, width / 2, height / 2, width, height));
  }, [animateTo]);

  const flyToNode = useCallback((nodeId: number) => {
    const index = layoutRef.current.indexById.get(nodeId);
    if (index === undefined) return;
    const targetNode = layoutRef.current.nodes[index];
    animateTo(cameraForNode(targetNode.x, targetNode.y, cameraRef.current.scale));
  }, [animateTo]);

  useEffect(() => {
    if (canvasRef.current) paletteRef.current = readMapPalette(canvasRef.current);
    scheduleDraw();
  }, [theme, accent, selectedId, searchTargetId, spaceTints, scheduleDraw]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (canvasRef.current) paletteRef.current = readMapPalette(canvasRef.current);
      scheduleDraw();
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [scheduleDraw]);

  useEffect(() => {
    const isFreshScope = lastResetKeyRef.current !== resetKey;
    const next = createLayout(graph.nodes, graph.edges, isFreshScope ? undefined : layoutRef.current.nodes);
    if (wantsLessMotion()) settleLayout(next);
    else if (isFreshScope && next.nodes.length > 0) {
      for (let i = 0; i < INITIAL_WARMUP_STEPS && next.active; i++) stepLayout(next);
    }
    layoutRef.current = next;
    if (isFreshScope && next.nodes.length > 0) {
      lastResetKeyRef.current = resetKey;
      fitToView(true);
    } else if (next.nodes.length === 0) {
      lastResetKeyRef.current = "";
    }
    if (hoveredIdRef.current !== null && !next.indexById.has(hoveredIdRef.current)) {
      hoveredIdRef.current = null;
      setHoveredId(null);
    }
    scheduleDraw();
  }, [graph, resetKey, fitToView, scheduleDraw]);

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
      if (wasZero && layoutRef.current.nodes.length > 0) fitToView(true);
      scheduleDraw();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    const detach = attachCanvasEvents({
      canvas, graphRef, layoutRef, cameraRef, sizeRef, hoveredIdRef,
      openNodeRef, focusNodeRef, contextNodeRef,
      onHoverChange: setHoveredId,
      onManualCamera: () => { targetCameraRef.current = null; },
      scheduleDraw,
      fitToView: () => fitToView(false),
    });

    return () => {
      observer.disconnect();
      detach();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [fitToView, scheduleDraw]);

  return { canvasRef, zoomBy, fitToView: () => fitToView(false), flyToNode, hoveredId };
}
