import {ScrollView, TextColor, TextStyle, TextView} from '@wearables-ui-toolkit/mrbd';
import {useEffect, useRef, useState} from 'react';
import {DockedPage} from './Shared';

const TYPES = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'touchmove',
  'mousedown', 'mousemove', 'click', 'keydown', 'scroll'];

// Shows what the glasses actually send this app during a pinch-and-twist.
export function GestureTestPage() {
  const counts = useRef<Record<string, number>>({});
  const last = useRef('none yet');
  const [text, setText] = useState({rows: 'none yet', last: 'none yet'});

  useEffect(() => {
    const on = (e: Event) => {
      if (e.type === 'keydown' && !e.isTrusted) return; // ignore keys this app sends itself
      counts.current[e.type] = (counts.current[e.type] ?? 0) + 1;
      if (e instanceof KeyboardEvent) last.current = `key ${e.key}`;
      else if (e instanceof WheelEvent) last.current = `wheel x${Math.round(e.deltaX)} y${Math.round(e.deltaY)}`;
      else if (e instanceof PointerEvent) last.current = `${e.type} ${e.pointerType} ${Math.round(e.clientX)},${Math.round(e.clientY)}`;
    };
    TYPES.forEach(t => document.addEventListener(t, on, {capture: true, passive: true}));
    const id = window.setInterval(() => {
      const rows = Object.entries(counts.current).map(([k, v]) => `${k} ${v}`).join(', ');
      setText({rows: rows || 'none yet', last: last.current});
    }, 200);
    return () => {
      TYPES.forEach(t => document.removeEventListener(t, on, {capture: true}));
      window.clearInterval(id);
    };
  }, []);

  return (
    <DockedPage header="Gesture Test" actions={[{title: 'Reset', onClick: () => { counts.current = {}; last.current = 'none yet'; }}]}>
      <ScrollView insetForHeader tabIndex={0} ariaLabel="Gesture test">
        <div className="content-inset">
          <TextView as="p" textStyle={TextStyle.BODY2}>
            Pinch and twist now, then read the counts.
          </TextView>
          <TextView as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
            RECEIVED
          </TextView>
          <TextView as="p" textStyle={TextStyle.BODY2}>
            {text.rows}
          </TextView>
          <TextView as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
            LAST EVENT
          </TextView>
          <TextView as="p" textStyle={TextStyle.BODY2}>
            {text.last}
          </TextView>
        </div>
      </ScrollView>
    </DockedPage>
  );
}
