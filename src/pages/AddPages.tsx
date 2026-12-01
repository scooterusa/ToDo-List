import {InputTextView, Page, ScrollView, Toast} from '@wearables-ui-toolkit/mrbd';
import {useState} from 'react';
import {useParams} from 'react-router-dom';
import {addCategory, addItem, visibleCategories} from '../core';
import {useSnap} from '../hooks';
import {MissingPage} from './Shared';

type EntryProps = {header: string; hint: string; actionLabel: string; onAdd: (text: string) => void};

// Tapping the field opens the glasses composer (voice dictation or handwriting).
function Entry({header, hint, actionLabel, onAdd}: EntryProps) {
  const [text, setText] = useState('');
  return (
    <Page headerText={header} enableSystemBarInset={false}>
      <ScrollView insetForHeader ariaLabel={header}>
        <div className="content-inset">
          <InputTextView
            text={text}
            hint={hint}
            actionLabel={actionLabel}
            onTextChange={setText}
            onSend={value => {
              onAdd(value);
              setText('');
              Toast.show('Added');
            }}
            inputProps={{'aria-label': hint, maxLength: 120}}
          />
        </div>
      </ScrollView>
    </Page>
  );
}

export function AddCategoryPage() {
  return <Entry header="Add List" hint="Name the list" actionLabel="Add list" onAdd={addCategory} />;
}

export function AddItemPage() {
  const {cid} = useParams();
  const {doc} = useSnap();
  const cat = visibleCategories(doc).find(c => c.id === cid);
  if (!cat) return <MissingPage />;
  return <Entry header="Add Task" hint="Say or type a task" actionLabel="Add task" onAdd={text => addItem(cat.id, text)} />;
}
