import { useReducer } from "react";

// Preserve the exact frame the visitor touches when scroll playback hands over.
export function useStudy(reducer, frames, preview) {
  const [manual, dispatch] = useReducer(
    (state, action) => action.type === "take" ? action.frame : reducer(state, action),
    frames[0],
  );
  const frame = frames[preview];
  function take(event) {
    if (frame && event.pointerType !== "touch") dispatch({type: "take", frame});
  }
  return [frame ?? manual, dispatch, {
    onPointerDownCapture: take, onClickCapture: take, onFocusCapture: take, onKeyDownCapture: take,
  }];
}

export function revealAnswer(control, selector) {
  if (innerWidth > 730) return;
  const root = control.closest("[data-shelf]");
  requestAnimationFrame(() => {
    const answer = root?.querySelector(selector);
    if (!answer?.isConnected) return;
    const rect = answer.getBoundingClientRect();
    if (rect.top < 84 || rect.bottom > innerHeight - 16) {
      answer.scrollIntoView({block: "nearest", behavior: "instant"});
    }
  });
}
