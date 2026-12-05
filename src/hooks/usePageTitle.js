import { useEffect } from "react";

const BASE_TITLE = "PlacementPilot";

/**
 * Updates document.title for the active page.
 * @param {string} title
 */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${BASE_TITLE}` : BASE_TITLE;
  }, [title]);
}
