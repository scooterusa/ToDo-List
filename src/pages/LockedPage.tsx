import {InputTextView, Page, ScrollView, TextStyle, TextView, Toast} from '@wearables-ui-toolkit/mrbd';
import {useState} from 'react';
import {setKey} from '../core';

export function LockedPage() {
  const [text, setText] = useState('');
  return (
    <Page headerText="Locked" enableSystemBarInset={false}>
      <ScrollView insetForHeader ariaLabel="Enter your key">
        <div className="content-inset">
          <TextView as="p" textStyle={TextStyle.BODY2}>
            Open this app with your key on the address, or enter it here.
          </TextView>
          <InputTextView
            text={text}
            hint="Your key"
            actionLabel="Unlock"
            onTextChange={setText}
            onSend={v => {
              if (setKey(v)) setText('');
              else Toast.show('Key must be 20 to 35 letters or digits');
            }}
            inputProps={{'aria-label': 'Your key', autoComplete: 'off', autoCapitalize: 'off', spellCheck: false}}
          />
        </div>
      </ScrollView>
    </Page>
  );
}
