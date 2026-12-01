import {ListItem, Toast, VerticalList} from '@wearables-ui-toolkit/mrbd';
import {useState} from 'react';
import {useParams} from 'react-router-dom';
import {deleteCategories, deleteItems, visibleCategories, visibleItems} from '../core';
import {useSnap} from '../hooks';
import {DockedPage, EmptyScroll, MissingPage} from './Shared';

type Row = {id: string; title: string};

// Switch rows to mark them, then the dock button deletes everything marked.
function DeleteList({header, rows, onDelete}: {header: string; rows: Row[]; onDelete: (ids: string[]) => void}) {
  const [marked, setMarked] = useState<string[]>([]);
  const live = marked.filter(id => rows.some(r => r.id === id));
  const toggle = (id: string) => setMarked(m => (m.includes(id) ? m.filter(x => x !== id) : [...m, id]));
  const remove = () => {
    onDelete(live);
    setMarked([]);
    Toast.show('Deleted');
  };

  return (
    <DockedPage
      header={header}
      actions={[{title: live.length ? `Delete ${live.length}` : 'Delete', onClick: remove, disabled: live.length === 0}]}>
      {rows.length === 0 ? (
        <EmptyScroll label="Nothing to delete" message="Nothing left to delete." />
      ) : (
        <VerticalList insetForHeader ariaLabel={header}>
          {rows.map(r => (
            <ListItem key={r.id} title={r.title} showSwitch checked={live.includes(r.id)} onCheckedChange={() => toggle(r.id)} />
          ))}
        </VerticalList>
      )}
    </DockedPage>
  );
}

export function DeleteCategoriesPage() {
  const {doc} = useSnap();
  const rows = visibleCategories(doc).map(c => ({id: c.id, title: c.name}));
  return <DeleteList header="Delete Lists" rows={rows} onDelete={deleteCategories} />;
}

export function DeleteItemsPage() {
  const {cid} = useParams();
  const {doc} = useSnap();
  const cat = visibleCategories(doc).find(c => c.id === cid);
  if (!cat) return <MissingPage />;
  const rows = visibleItems(cat).map(i => ({id: i.id, title: i.text}));
  return <DeleteList header="Delete Tasks" rows={rows} onDelete={ids => deleteItems(cat.id, ids)} />;
}
