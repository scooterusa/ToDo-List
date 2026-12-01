import {Button, ButtonRail, Page, ScrollView, TextStyle, TextView} from '@wearables-ui-toolkit/mrbd';
import type {ReactNode} from 'react';

export type DockAction = {title: string; onClick: () => void; disabled?: boolean};

export function Dock({actions}: {actions: DockAction[]}) {
  return (
    <div className="action-dock">
      <ButtonRail>
        {actions.map(a => (
          <Button key={a.title} title={a.title} onClick={a.onClick} disabled={a.disabled} />
        ))}
      </ButtonRail>
    </div>
  );
}

/** Page with a single vertical owner (passed as children) above a bottom action dock. */
export function DockedPage({header, actions, children}: {header: string; actions: DockAction[]; children: ReactNode}) {
  return (
    <Page headerText={header} enableSystemBarInset={false}>
      <div className="action-page-shell">
        {children}
        <Dock actions={actions} />
      </div>
    </Page>
  );
}

export function EmptyScroll({label, message}: {label: string; message: string}) {
  return (
    <ScrollView insetForHeader tabIndex={0} ariaLabel={label}>
      <div className="content-inset">
        <TextView as="p" textStyle={TextStyle.BODY2}>
          {message}
        </TextView>
      </div>
    </ScrollView>
  );
}

export function MissingPage() {
  return (
    <Page headerText="Not found" enableSystemBarInset={false}>
      <ScrollView insetForHeader tabIndex={0} ariaLabel="Not found">
        <div className="content-inset">
          <TextView as="p" textStyle={TextStyle.BODY2}>
            This list no longer exists.
          </TextView>
        </div>
      </ScrollView>
    </Page>
  );
}
