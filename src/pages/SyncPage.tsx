import {InputTextView, ScrollView, TextColor, TextStyle, TextView, Toast} from '@wearables-ui-toolkit/mrbd';
import {useState} from 'react';
import {forgetKey, hasDefaultSyncUrl, setSyncCfg, setSyncUrl, syncReady} from '../core';
import {useSnap} from '../hooks';
import {DockedPage} from './Shared';

const STATUS = {off: 'Not connected', syncing: 'Syncing', ok: 'Synced', error: 'Sync error'} as const;

export function SyncPage() {
  const snap = useSnap();
  const [url, setUrl] = useState('');
  const [cfId, setCfId] = useState('');
  const [cfSecret, setCfSecret] = useState('');
  const ready = syncReady(snap);

  return (
    <DockedPage
      header="Sync"
      actions={[{title: 'Forget key', onClick: () => { forgetKey(); Toast.show('Key removed'); }}]}>
      <ScrollView insetForHeader tabIndex={0} ariaLabel="Sync">
        <div className="content-inset">
          <TextView as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
            STATUS
          </TextView>
          <TextView as="p" textStyle={TextStyle.BODY2}>
            {ready ? STATUS[snap.sync] : 'Not connected'}
          </TextView>
          {hasDefaultSyncUrl ? null : (
            <>
              <TextView as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
                SYNC URL
              </TextView>
              <InputTextView
                text={url}
                hint={snap.cfg.url ? 'URL saved' : 'Sync URL'}
                actionLabel="Save URL"
                onTextChange={setUrl}
                onSend={v => { setSyncUrl(v); setUrl(''); Toast.show('URL saved'); }}
                inputProps={{'aria-label': 'Sync URL', inputMode: 'url', autoComplete: 'off'}}
              />
            </>
          )}
          <TextView as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
            ACCESS CLIENT ID
          </TextView>
          <InputTextView
            text={cfId}
            hint={snap.cfg.cfId ? 'ID saved' : 'Optional'}
            actionLabel="Save ID"
            onTextChange={setCfId}
            onSend={v => { setSyncCfg({cfId: v.trim()}); setCfId(''); Toast.show('ID saved'); }}
            inputProps={{'aria-label': 'Access client ID', autoComplete: 'off'}}
          />
          <TextView as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
            ACCESS CLIENT SECRET
          </TextView>
          <InputTextView
            text={cfSecret}
            hint={snap.cfg.cfSecret ? 'Secret saved' : 'Optional'}
            actionLabel="Save secret"
            onTextChange={setCfSecret}
            onSend={v => { setSyncCfg({cfSecret: v.trim()}); setCfSecret(''); Toast.show('Secret saved'); }}
            inputProps={{'aria-label': 'Access client secret', autoComplete: 'off'}}
          />
        </div>
      </ScrollView>
    </DockedPage>
  );
}
