import type { Action } from "../midi/types";
export interface ViewerState {
  page: number;
  pages: number;
  zoom: number;
  stage: boolean;
}
export function applyAction(state: ViewerState, action: Action): ViewerState {
  let { page, zoom, stage } = state;
  switch (action) {
    case "NEXT_PAGE":
      page++;
      break;
    case "PREVIOUS_PAGE":
      page--;
      break;
    case "FIRST_PAGE":
      page = 1;
      break;
    case "LAST_PAGE":
      page = state.pages;
      break;
    case "ZOOM_IN":
      zoom += 0.1;
      break;
    case "ZOOM_OUT":
      zoom -= 0.1;
      break;
    case "TOGGLE_STAGE_MODE":
      stage = !stage;
      break;
  }
  return {
    ...state,
    page: Math.max(1, Math.min(Math.max(1, state.pages), page)),
    zoom: Math.max(0.25, Math.min(4, Math.round(zoom * 100) / 100)),
    stage,
  };
}
