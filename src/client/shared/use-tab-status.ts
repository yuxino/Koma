import { useEffect, useRef } from "react";
import { createTabStatusController, type TabStatusController, type TabStatusSnapshot } from "./tab-status.js";

export function useTabExecutionStatus(snapshot: TabStatusSnapshot, titleEpoch = ""): void {
  const controllerRef = useRef<TabStatusController | null>(null);

  useEffect(() => {
    const controller = createTabStatusController({ document, window });
    controllerRef.current = controller;
    controller.update(snapshot);
    return () => {
      controller.stop();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.update(snapshot);
  }, [snapshot.language, snapshot.baseTitle, snapshot.activity.kind, snapshot.activity.work, snapshot.activity.percent, snapshot.activity.stage, titleEpoch]);
}
