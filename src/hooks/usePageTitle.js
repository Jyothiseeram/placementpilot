import { useEffect } from "react";

const BASE_TITLE = "PlacementPilot";
const DEFAULT_DESCRIPTION =
  "PlacementPilot helps engineering students prepare for campus placements with structured roadmaps, practice, and readiness tracking.";

/**
 * Updates document.title and the meta description for the active page.
 * @param {string} title
 * @param {string} [description]
 */
export function usePageTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | ${BASE_TITLE}` : BASE_TITLE;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", description || DEFAULT_DESCRIPTION);
    }
  }, [title, description]);
}
